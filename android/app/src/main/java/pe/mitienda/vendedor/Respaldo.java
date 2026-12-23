package pe.mitienda.vendedor;

import android.annotation.TargetApi;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.AtomicFile;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.Charset;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * La copia que se guarda sola, sin preguntar nada:
 *  1. en el celular (files/respaldo/), cada vez que hay cambios;
 *  2. en Descargas/Mi Tienda/, una vez al día: queda aunque se borre la app;
 *  3. en la cuenta de Google del dueño: Android sube el punto 1 de noche (ver RespaldoAgente y res/xml/).
 */
final class Respaldo {

    private static final String TAG = "MiTienda";
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final long UN_DIA = 24 * 60 * 60 * 1000L;
    private static final String ARCHIVO = "mi-tienda-copia.json";
    static final String PREFERENCIAS = "respaldo";
    /** Un solo hilo: las copias se escriben en orden y nunca dos a la vez. */
    private static final ExecutorService HILO = Executors.newSingleThreadExecutor();

    private Respaldo() {
    }

    private static AtomicFile archivo(Context contexto) {
        File carpeta = new File(contexto.getFilesDir(), "respaldo");
        if (!carpeta.isDirectory() && !carpeta.mkdirs()) {
            Log.w(TAG, "No se pudo crear la carpeta de la copia");
        }
        return new AtomicFile(new File(carpeta, "mi-tienda.json"));
    }

    static void guardar(Context contexto, final String texto) {
        final Context app = contexto.getApplicationContext();
        HILO.execute(new Runnable() {
            @Override
            public void run() {
                byte[] datos = texto.getBytes(UTF8);
                AtomicFile destino = archivo(app);
                FileOutputStream salida = null;
                try {
                    salida = destino.startWrite();
                    salida.write(datos);
                    destino.finishWrite(salida);
                } catch (IOException e) {
                    destino.failWrite(salida);
                    Log.w(TAG, "No se pudo guardar la copia", e);
                    return;
                }
                SharedPreferences p = app.getSharedPreferences(PREFERENCIAS, Context.MODE_PRIVATE);
                long ahora = System.currentTimeMillis();
                p.edit().putLong("celular", ahora).apply();
                if (Build.VERSION.SDK_INT >= 29 && ahora - p.getLong("descargas", 0) >= UN_DIA
                        && Api29.enDescargas(app, p, datos)) {
                    p.edit().putLong("descargas", ahora).apply();
                }
            }
        });
    }

    /** La copia guardada (también la que volvió sola desde Google en un celular nuevo), o "". */
    static String leer(Context contexto) {
        try {
            return new String(archivo(contexto).readFully(), UTF8);
        } catch (IOException e) {
            return "";
        }
    }

    /** {celular, google}: cuándo se guardó por última vez en cada lado (0 = todavía no). */
    static String estado(Context contexto) {
        SharedPreferences p = contexto.getSharedPreferences(PREFERENCIAS, Context.MODE_PRIVATE);
        try {
            return new JSONObject().put("celular", p.getLong("celular", 0)).put("google", p.getLong("google", 0)).toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    /** Android 10 en adelante deja escribir en Descargas sin pedir permiso. Siempre el mismo archivo. */
    @TargetApi(29)
    private static final class Api29 {
        static boolean enDescargas(Context contexto, SharedPreferences p, byte[] datos) {
            ContentResolver resolver = contexto.getContentResolver();
            String guardada = p.getString("uri", null);
            if (guardada != null && escribir(resolver, Uri.parse(guardada), datos)) {
                return true;
            }
            ContentValues valores = new ContentValues();
            valores.put(MediaStore.MediaColumns.DISPLAY_NAME, ARCHIVO);
            valores.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            valores.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Mi Tienda");
            try {
                Uri nueva = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, valores);
                if (nueva == null || !escribir(resolver, nueva, datos)) {
                    return false;
                }
                p.edit().putString("uri", nueva.toString()).apply();
                return true;
            } catch (RuntimeException e) {
                Log.w(TAG, "No se pudo dejar la copia en Descargas", e);
                return false;
            }
        }

        private static boolean escribir(ContentResolver resolver, Uri destino, byte[] datos) {
            try (OutputStream salida = resolver.openOutputStream(destino, "wt")) {
                if (salida == null) {
                    return false;
                }
                salida.write(datos);
                return true;
            } catch (IOException | RuntimeException e) {
                // El dueño borró o movió el archivo: se crea otro.
                return false;
            }
        }
    }
}
