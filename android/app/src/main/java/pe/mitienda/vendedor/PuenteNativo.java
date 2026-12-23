package pe.mitienda.vendedor;

import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Lo que la web le puede pedir a Android: window.TiendaNativa (ver web/js/nativo.js).
 * Android llama a estos métodos fuera del hilo de la pantalla; lo que toca la pantalla se pasa a ese hilo.
 */
final class PuenteNativo {

    private final MainActivity actividad;
    private final YapeAlmacen almacen;

    PuenteNativo(MainActivity actividad) {
        this.actividad = actividad;
        this.almacen = YapeAlmacen.de(actividad);
    }

    /** {disponible, activo, voz, oye} */
    @JavascriptInterface
    public String estado() {
        JSONObject o = new JSONObject();
        try {
            o.put("disponible", true);
            o.put("activo", YapeListenerService.permisoActivo(actividad));
            o.put("voz", almacen.vozActiva());
            o.put("oye", actividad.puedeOir());
        } catch (JSONException e) {
            return "{\"disponible\":true,\"activo\":false,\"voz\":true}";
        }
        return o.toString();
    }

    @JavascriptInterface
    public void abrirPermiso() {
        actividad.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                actividad.abrirPermiso();
            }
        });
    }

    @JavascriptInterface
    public String yapesPendientes() {
        return almacen.pendientesJson();
    }

    /** idsJson: ["id1", "id2"] de los Yapes que la web ya guardó. */
    @JavascriptInterface
    public void confirmarYapes(String idsJson) {
        try {
            JSONArray lista = new JSONArray(idsJson);
            List<String> ids = new ArrayList<>();
            for (int i = 0; i < lista.length(); i++) {
                ids.add(lista.getString(i));
            }
            almacen.confirmar(ids);
        } catch (JSONException e) {
            // Sin confirmar, los Yapes se vuelven a entregar la próxima vez: no se pierde nada.
        }
    }

    /** nombresJson: ["Pan", "Leche"]. Lo que se oiga vuelve por window.TiendaVoz.oido(). */
    @JavascriptInterface
    public void escuchar(String nombresJson) {
        final ArrayList<String> nombres = new ArrayList<>();
        try {
            JSONArray lista = new JSONArray(nombresJson);
            for (int i = 0; i < lista.length(); i++) {
                nombres.add(lista.getString(i));
            }
        } catch (JSONException e) {
            // Sin nombres también escucha.
        }
        actividad.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                actividad.escuchar(nombres);
            }
        });
    }

    @JavascriptInterface
    public void hablar(String texto) {
        Voz.de(actividad).hablar(texto);
    }

    @JavascriptInterface
    public void vozActiva(boolean activa) {
        almacen.vozActiva(activa);
    }

    /** La copia completa, para guardarla sola. */
    @JavascriptInterface
    public void guardarRespaldo(String contenido) {
        Respaldo.guardar(actividad, contenido);
    }

    @JavascriptInterface
    public String respaldoGuardado() {
        return Respaldo.leer(actividad);
    }

    /** {celular, google} */
    @JavascriptInterface
    public String estadoRespaldo() {
        return Respaldo.estado(actividad);
    }

    @JavascriptInterface
    public void enviarCopia(String nombre, String contenido) {
        actividad.enviarCopia(contenido);
    }

    @JavascriptInterface
    public void pantallaEncendida(final boolean encendida) {
        actividad.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                actividad.pantallaEncendida(encendida);
            }
        });
    }

    /** Los últimos avisos de Yape tal como llegaron: [{at, titulo, texto, resultado, monto}]. */
    @JavascriptInterface
    public String diagnostico() {
        return almacen.diagnosticoJson();
    }
}
