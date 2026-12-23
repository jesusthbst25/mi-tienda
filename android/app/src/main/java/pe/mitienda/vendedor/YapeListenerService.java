package pe.mitienda.vendedor;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;

import java.util.ArrayList;
import java.util.List;

/**
 * Lee los avisos de la app Yape de este celular (solo esos: los de otras apps ni se miran).
 * Un pago recibido se guarda, se dice en voz alta y se avisa a la pantalla si está abierta.
 */
public final class YapeListenerService extends NotificationListenerService {

    static final String PAQUETE_YAPE = "com.bcp.innovacxion.yapeapp";
    private static final String TAG = "MiTienda";
    private static final long DOS_MINUTOS = 2 * 60 * 1000L;

    private static volatile boolean conectado;

    static boolean conectado() {
        return conectado;
    }

    /** true si el vendedor ya le dio permiso a Mi Tienda para leer los avisos. */
    static boolean permisoActivo(Context contexto) {
        ComponentName mio = new ComponentName(contexto, YapeListenerService.class);
        if (Build.VERSION.SDK_INT >= 27) {
            NotificationManager avisos = contexto.getSystemService(NotificationManager.class);
            return avisos != null && avisos.isNotificationListenerAccessGranted(mio);
        }
        String activos = Settings.Secure.getString(contexto.getContentResolver(), "enabled_notification_listeners");
        if (activos == null) {
            return false;
        }
        for (String nombre : activos.split(":")) {
            if (mio.equals(ComponentName.unflattenFromString(nombre))) {
                return true;
            }
        }
        return false;
    }

    @Override
    public void onListenerConnected() {
        conectado = true;
        // Los avisos que ya estaban en la barra (por ejemplo, después de reiniciar el celular).
        try {
            StatusBarNotification[] activas = getActiveNotifications();
            if (activas != null) {
                for (StatusBarNotification aviso : activas) {
                    procesar(aviso);
                }
            }
        } catch (RuntimeException e) {
            Log.w(TAG, "No se pudieron revisar los avisos activos", e);
        }
    }

    @Override
    public void onListenerDisconnected() {
        conectado = false;
    }

    @Override
    public void onNotificationPosted(StatusBarNotification aviso) {
        try {
            procesar(aviso);
        } catch (RuntimeException e) {
            Log.w(TAG, "No se pudo leer un aviso", e);
        }
    }

    private void procesar(StatusBarNotification aviso) {
        if (aviso == null || !PAQUETE_YAPE.equals(aviso.getPackageName())) {
            return;
        }
        Notification notificacion = aviso.getNotification();
        if (notificacion == null || (notificacion.flags & Notification.FLAG_GROUP_SUMMARY) != 0) {
            return;
        }
        Bundle extras = notificacion.extras;
        if (extras == null) {
            return;
        }
        String titulo = texto(extras.getCharSequence(Notification.EXTRA_TITLE_BIG));
        if (titulo.isEmpty()) {
            titulo = texto(extras.getCharSequence(Notification.EXTRA_TITLE));
        }
        String cuerpo = texto(extras.getCharSequence(Notification.EXTRA_BIG_TEXT));
        if (cuerpo.isEmpty()) {
            cuerpo = texto(extras.getCharSequence(Notification.EXTRA_TEXT));
        }
        long llego = aviso.getPostTime();
        // La hora propia del aviso identifica un aviso repetido; si no la trae, vale la hora en que llegó.
        long cuando = notificacion.when > 0 ? notificacion.when : llego;
        boolean reciente = System.currentTimeMillis() - llego < DOS_MINUTOS;
        YapeAlmacen almacen = YapeAlmacen.de(this);
        // Cómo se parte el aviso en pagos y el id de cada uno: AvisoYape (probado en AvisoYapeTest).
        for (AvisoYape.Pago pago : AvisoYape.pagos(aviso.getKey(), cuando, titulo, cuerpo, lineas(extras))) {
            YapeParser.Resultado leido = YapeParser.parsear(pago.titulo, pago.texto);
            almacen.anotarDiagnostico(pago.id, llego, titulo, pago.texto, leido);
            if (leido == null) {
                continue;
            }
            EventoYape evento = new EventoYape(pago.id, llego, leido.monto, leido.nombre, leido.codigo, leido.estado,
                    AvisoYape.crudo(titulo, pago.texto));
            if (almacen.agregar(evento) && reciente && almacen.vozActiva()) {
                Voz.de(this).hablar(YapeVoz.texto(leido.monto, leido.nombre, leido.codigo, leido.estado));
            }
        }
    }

    /** Las líneas sueltas del aviso (las trae cuando junta varios mensajes), sin las vacías. */
    private static List<String> lineas(Bundle extras) {
        List<String> lineas = new ArrayList<>();
        CharSequence[] crudas = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
        if (crudas != null) {
            for (CharSequence linea : crudas) {
                String t = texto(linea);
                if (!t.isEmpty()) {
                    lineas.add(t);
                }
            }
        }
        return lineas;
    }

    private static String texto(CharSequence valor) {
        return valor == null ? "" : valor.toString().trim();
    }
}
