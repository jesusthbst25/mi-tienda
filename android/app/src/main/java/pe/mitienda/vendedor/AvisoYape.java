package pe.mitienda.vendedor;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Cómo se parte un aviso de Yape en pagos y con qué id se guarda cada uno.
 * No usa nada de Android, así se prueba en la PC.
 */
final class AvisoYape {

    /** Un pago dentro del aviso: el título y el texto que se leen, y su id. */
    static final class Pago {
        final String titulo;
        final String texto;
        final String id;

        Pago(String titulo, String texto, String id) {
            this.titulo = titulo;
            this.texto = texto;
            this.id = id;
        }
    }

    private AvisoYape() {
    }

    /**
     * Si el aviso trae varias líneas con montos (varios pagos juntos), cada una es un pago.
     * Si no, todo el texto es uno solo, para que el código de seguridad en otra línea no se pierda.
     *
     * @param clave  la clave del aviso en Android (StatusBarNotification.getKey())
     * @param cuando la hora propia del aviso o, si no la trae, la hora en que llegó
     * @param titulo el título ("" si no tiene)
     * @param cuerpo el texto largo o, si no hay, el corto ("" si no tiene)
     * @param lineas las líneas sueltas del aviso, sin vacías (lista vacía si no tiene)
     */
    static List<Pago> pagos(String clave, long cuando, String titulo, String cuerpo, List<String> lineas) {
        List<String> conMonto = new ArrayList<>();
        for (String linea : lineas) {
            if (tieneMonto(linea)) {
                conMonto.add(linea);
            }
        }
        List<Pago> pagos = new ArrayList<>();
        if (conMonto.size() > 1) {
            // Cada línea se lee sola: el título de un aviso así es un resumen («2 pagos»), no un nombre.
            // El id no lleva la hora ni el título: cuando Yape actualiza el aviso con un pago más,
            // los que ya estaban siguen siendo los mismos y no se cuentan otra vez.
            // Dos líneas iguales sí son dos pagos: se numeran (#0, #1...).
            Map<String, Integer> vistas = new HashMap<>();
            for (String linea : conMonto) {
                Integer antes = vistas.get(linea);
                int numero = antes == null ? 0 : antes;
                vistas.put(linea, numero + 1);
                pagos.add(new Pago("", linea, YapeParser.idEvento(clave, 0L, linea + "\n#" + numero)));
            }
            return pagos;
        }
        StringBuilder todo = new StringBuilder(cuerpo);
        for (String linea : lineas) {
            if (!cuerpo.contains(linea)) {
                todo.append(todo.length() > 0 ? "\n" : "").append(linea);
            }
        }
        String texto = todo.toString();
        pagos.add(new Pago(titulo, texto, YapeParser.idEvento(clave, cuando, crudo(titulo, texto))));
        return pagos;
    }

    /** El aviso tal como se guarda: título y texto. */
    static String crudo(String titulo, String texto) {
        return titulo.isEmpty() ? texto : titulo + "\n" + texto;
    }

    private static boolean tieneMonto(String linea) {
        return linea.contains("S/") || linea.contains("s/");
    }
}
