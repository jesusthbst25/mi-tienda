package pe.mitienda.vendedor;

import android.content.Context;
import android.speech.tts.TextToSpeech;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * La voz que dice quién pagó. Una sola para toda la app (pantalla y lector de Yape).
 * Usa el volumen de multimedia: así habla aunque el celular esté en vibración.
 */
final class Voz implements TextToSpeech.OnInitListener {

    private static Voz unica;

    private final TextToSpeech tts;
    private final List<String> enEspera = new ArrayList<>();
    private boolean lista;
    private boolean fallo;
    private int contador;

    static synchronized Voz de(Context contexto) {
        if (unica == null) {
            unica = new Voz(contexto.getApplicationContext());
        }
        return unica;
    }

    private Voz(Context contexto) {
        tts = new TextToSpeech(contexto, this);
    }

    @Override
    public synchronized void onInit(int estado) {
        if (estado != TextToSpeech.SUCCESS) {
            fallo = true;
            enEspera.clear();
            return;
        }
        elegirIdioma();
        lista = true;
        for (String texto : enEspera) {
            decir(texto);
        }
        enEspera.clear();
    }

    /** Español de Perú si el celular lo tiene; si no, otro español de América; si no, cualquier español. */
    private void elegirIdioma() {
        for (String etiqueta : new String[] {"es-PE", "es-US", "es-MX", "es-419"}) {
            Locale idioma = Locale.forLanguageTag(etiqueta);
            if (tts.isLanguageAvailable(idioma) >= TextToSpeech.LANG_COUNTRY_AVAILABLE) {
                tts.setLanguage(idioma);
                return;
            }
        }
        Locale espanol = Locale.forLanguageTag("es");
        if (tts.isLanguageAvailable(espanol) >= TextToSpeech.LANG_AVAILABLE) {
            tts.setLanguage(espanol);
        }
    }

    synchronized void hablar(String texto) {
        if (texto == null || texto.isEmpty() || fallo) {
            return;
        }
        if (!lista) {
            if (enEspera.size() < 5) {
                enEspera.add(texto);
            }
            return;
        }
        decir(texto);
    }

    private void decir(String texto) {
        contador++;
        tts.speak(texto, TextToSpeech.QUEUE_ADD, null, "mi-tienda-" + contador);
    }
}
