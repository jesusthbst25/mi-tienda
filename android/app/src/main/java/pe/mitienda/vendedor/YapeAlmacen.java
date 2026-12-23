package pe.mitienda.vendedor;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.AtomicFile;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

/**
 * Guarda en el celular los Yapes que llegaron, hasta que la pantalla los recibe,
 * y los últimos avisos tal como vinieron (para el diagnóstico de Ajustes).
 * Lo usan el lector de Yape y la pantalla, cada uno desde su hilo: todo va sincronizado.
 */
final class YapeAlmacen {

    private static final String TAG = "MiTienda";
    private static final int MAX_DIAGNOSTICO = 30;
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final Handler PRINCIPAL = new Handler(Looper.getMainLooper());

    private static YapeAlmacen unico;
    private static volatile Runnable alGuardar;

    private final AtomicFile archivoEventos;
    private final AtomicFile archivoDiagnostico;
    private final SharedPreferences preferencias;
    private final ListaEventos lista = new ListaEventos();
    /** El aviso más nuevo primero. */
    private final List<JSONObject> diagnostico = new ArrayList<>();

    static synchronized YapeAlmacen de(Context contexto) {
        if (unico == null) {
            unico = new YapeAlmacen(contexto.getApplicationContext());
        }
        return unico;
    }

    private YapeAlmacen(Context contexto) {
        File carpeta = contexto.getFilesDir();
        archivoEventos = new AtomicFile(new File(carpeta, "yapes.json"));
        archivoDiagnostico = new AtomicFile(new File(carpeta, "diagnostico.json"));
        preferencias = contexto.getSharedPreferences("mi-tienda", Context.MODE_PRIVATE);
        cargar();
    }

    /** La pantalla se anota aquí para enterarse al instante de un Yape nuevo (null para dejar de escuchar). */
    static void alGuardar(Runnable accion) {
        alGuardar = accion;
    }

    /** false si ese aviso ya estaba guardado. */
    synchronized boolean agregar(EventoYape evento) {
        if (!lista.agregar(evento)) {
            return false;
        }
        lista.podar(System.currentTimeMillis());
        escribir(archivoEventos, eventosJson(lista.todos(), true));
        Runnable accion = alGuardar;
        if (accion != null) {
            PRINCIPAL.post(accion);
        }
        return true;
    }

    /** Lo que espera la web en yapesPendientes(): [{id, at, monto, nombre, codigo, estado, origen, crudo}]. */
    synchronized String pendientesJson() {
        return eventosJson(lista.pendientes(), false);
    }

    synchronized void confirmar(Collection<String> ids) {
        lista.confirmar(ids);
        lista.podar(System.currentTimeMillis());
        escribir(archivoEventos, eventosJson(lista.todos(), true));
    }

    /** Anota un aviso de Yape tal como llegó. false si ya estaba anotado. */
    synchronized boolean anotarDiagnostico(String id, long at, String titulo, String texto, YapeParser.Resultado leido) {
        for (JSONObject o : diagnostico) {
            if (id.equals(o.optString("id"))) {
                return false;
            }
        }
        try {
            JSONObject o = new JSONObject();
            o.put("id", id);
            o.put("at", at);
            o.put("titulo", titulo);
            o.put("texto", texto);
            o.put("resultado", leido == null ? "ignorado" : leido.estado);
            o.put("monto", leido == null ? 0 : leido.monto);
            diagnostico.add(0, o);
        } catch (JSONException e) {
            return false;
        }
        while (diagnostico.size() > MAX_DIAGNOSTICO) {
            diagnostico.remove(diagnostico.size() - 1);
        }
        JSONArray salida = new JSONArray();
        for (JSONObject o : diagnostico) {
            salida.put(o);
        }
        escribir(archivoDiagnostico, salida.toString());
        return true;
    }

    synchronized String diagnosticoJson() {
        JSONArray salida = new JSONArray();
        for (JSONObject o : diagnostico) {
            salida.put(o);
        }
        return salida.toString();
    }

    boolean vozActiva() {
        return preferencias.getBoolean("voz", true);
    }

    void vozActiva(boolean activa) {
        preferencias.edit().putBoolean("voz", activa).apply();
    }

    private static String eventosJson(List<EventoYape> eventos, boolean paraGuardar) {
        JSONArray salida = new JSONArray();
        for (EventoYape e : eventos) {
            try {
                JSONObject o = new JSONObject();
                o.put("id", e.id);
                o.put("at", e.at);
                o.put("monto", e.monto);
                o.put("nombre", e.nombre == null ? JSONObject.NULL : e.nombre);
                o.put("codigo", e.codigo == null ? JSONObject.NULL : e.codigo);
                o.put("estado", e.estado);
                o.put("crudo", e.crudo == null ? "" : e.crudo);
                if (paraGuardar) {
                    o.put("entregado", e.entregado);
                } else {
                    o.put("origen", "android");
                }
                salida.put(o);
            } catch (JSONException ignorado) {
                // Un evento con datos raros no debe impedir que lleguen los demás.
            }
        }
        return salida.toString();
    }

    private void cargar() {
        try {
            JSONArray eventos = new JSONArray(leer(archivoEventos));
            for (int i = 0; i < eventos.length(); i++) {
                JSONObject o = eventos.getJSONObject(i);
                EventoYape e = new EventoYape(o.getString("id"), o.getLong("at"), o.getLong("monto"),
                        texto(o, "nombre"), texto(o, "codigo"), o.optString("estado", YapeParser.DUDOSO),
                        o.optString("crudo", ""));
                e.entregado = o.optBoolean("entregado", false);
                lista.agregar(e);
            }
        } catch (IOException | JSONException e) {
            Log.w(TAG, "No se pudieron leer los Yapes guardados", e);
        }
        try {
            JSONArray avisos = new JSONArray(leer(archivoDiagnostico));
            for (int i = 0; i < avisos.length() && i < MAX_DIAGNOSTICO; i++) {
                diagnostico.add(avisos.getJSONObject(i));
            }
        } catch (IOException | JSONException e) {
            Log.w(TAG, "No se pudo leer el diagnóstico", e);
        }
    }

    private static String texto(JSONObject o, String clave) {
        return o.isNull(clave) ? null : o.optString(clave, null);
    }

    private static String leer(AtomicFile archivo) throws IOException {
        try {
            return new String(archivo.readFully(), UTF8);
        } catch (FileNotFoundException e) {
            return "[]";
        }
    }

    private static void escribir(AtomicFile archivo, String contenido) {
        FileOutputStream salida = null;
        try {
            salida = archivo.startWrite();
            salida.write(contenido.getBytes(UTF8));
            archivo.finishWrite(salida);
        } catch (IOException e) {
            if (salida != null) {
                archivo.failWrite(salida);
            }
            Log.w(TAG, "No se pudo guardar", e);
        }
    }
}
