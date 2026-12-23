package pe.mitienda.vendedor;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** Lo que dice la voz. La demostración de la página debe decir lo mismo (tests/web/demo.test.js). */
public class YapeVozTest {

    @Test
    public void diceNombreMontoYCodigo() {
        assertEquals("Yape de Rosa Pérez. 12 soles con 50 céntimos. Código 4, 7, 1.",
                YapeVoz.texto(1250, "Rosa Pérez", "471", "ok"));
    }

    @Test
    public void sinNombreDiceLlegoUnYape() {
        assertEquals("Llegó un Yape. 12 soles con 50 céntimos.", YapeVoz.texto(1250, null, null, "ok"));
        assertEquals("Llegó un Yape. 12 soles con 50 céntimos.", YapeVoz.texto(1250, "", "", "ok"));
    }

    @Test
    public void quitaElAsteriscoConQueYapeTapaElApellido() {
        // Así llega el nombre en un aviso de verdad: con el apellido cortado y un asterisco.
        assertEquals("Yape de Rosa Per. 50 céntimos. Código 4, 7, 1.",
                YapeVoz.texto(50, "Rosa Per*", "471", "ok"));
    }

    @Test
    public void unNombreSoloDeSimbolosSeDiceComoSinNombre() {
        assertEquals("Llegó un Yape. 50 céntimos.", YapeVoz.texto(50, "***", null, "ok"));
    }

    @Test
    public void elNombreConservaTildesGuionesYApostrofes() {
        assertEquals("Yape de Ana-Lucía O'Brien. 1 sol.", YapeVoz.texto(100, "Ana-Lucía O'Brien", null, "ok"));
    }

    @Test
    public void unAvisoDudosoPideRevisar() {
        assertEquals("Llegó un aviso de Yape. Revisa el monto en tu Yape.",
                YapeVoz.texto(3000, null, null, "dudoso"));
    }

    @Test
    public void elYapeDePracticaSuenaIgualQueEnLaWeb() {
        assertEquals("Yape de Cliente de práctica. 1 sol con 50 céntimos. Código 8, 9, 5.",
                YapeVoz.texto(150, "Cliente de práctica", "895", "ok"));
    }

    @Test
    public void montoEnPalabrasComoEnLaWeb() {
        assertEquals("12 soles con 50 céntimos", YapeVoz.montoEnPalabras(1250));
        assertEquals("1 sol", YapeVoz.montoEnPalabras(100));
        assertEquals("50 céntimos", YapeVoz.montoEnPalabras(50));
        assertEquals("12 soles", YapeVoz.montoEnPalabras(1200));
        assertEquals("1 sol con 5 céntimos", YapeVoz.montoEnPalabras(105));
        assertEquals("1 céntimo", YapeVoz.montoEnPalabras(1));
        assertEquals("0 soles", YapeVoz.montoEnPalabras(0));
    }
}
