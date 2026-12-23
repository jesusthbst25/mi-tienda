package pe.mitienda.vendedor;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Qué avisos de Yape cuentan como plata que llegó, y cuáles nunca. */
public class YapeParserTest {

    private static YapeParser.Resultado leer(String titulo, String texto) {
        return YapeParser.parsear(titulo, texto);
    }

    @Test
    public void leeElPagoConNombreYCodigoDeSeguridad() {
        YapeParser.Resultado r = leer("Confirmación de Pago",
                "Yape! Rosa Pérez te envió un pago por S/ 12.50. El cód. de seguridad es: 471");
        assertNotNull(r);
        assertEquals("ok", r.estado);
        assertEquals(1250L, r.monto);
        assertEquals("Rosa Pérez", r.nombre);
        assertEquals("471", r.codigo);
    }

    @Test
    public void leeUnPagoSinCodigoNiDecimales() {
        YapeParser.Resultado r = leer(null, "Juan P. te envió un pago por S/ 5");
        assertNotNull(r);
        assertEquals("ok", r.estado);
        assertEquals(500L, r.monto);
        assertEquals("Juan P.", r.nombre);
        assertNull(r.codigo);
    }

    @Test
    public void leeMilesConComaYSinNombre() {
        YapeParser.Resultado r = leer("Yape", "Te yapearon S/ 1,250.00");
        assertNotNull(r);
        assertEquals("ok", r.estado);
        assertEquals(125000L, r.monto);
        assertNull(r.nombre);
    }

    @Test
    public void leeElNombreQueVieneDespuesDelMonto() {
        YapeParser.Resultado r = leer(null, "Recibiste S/ 8.00 de María López");
        assertNotNull(r);
        assertEquals("ok", r.estado);
        assertEquals(800L, r.monto);
        assertEquals("María López", r.nombre);
    }

    @Test
    public void leeDecimalesConComa() {
        YapeParser.Resultado r = leer(null, "Pedro te envió un pago por S/ 7,50");
        assertNotNull(r);
        assertEquals(750L, r.monto);
        assertEquals("Pedro", r.nombre);
    }

    @Test
    public void guardaElCeroDelCodigoDeSeguridad() {
        YapeParser.Resultado r = leer("Confirmación de Pago",
                "Yape! Ana Ruiz te envió un pago por S/ 3. Código de seguridad: 095");
        assertNotNull(r);
        assertEquals(300L, r.monto);
        assertEquals("095", r.codigo);
    }

    @Test
    public void leeElMontoEscritoDeOtrasFormas() {
        assertEquals(1250L, leer(null, "Rosa te envió S/ 12.50").monto);
        assertEquals(1250L, leer(null, "Rosa te envió S/.12.50").monto);
        assertEquals(125000L, leer(null, "Rosa te envió S/ 1,250").monto);
        assertEquals(50L, leer(null, "Rosa te envió S/ 0.5").monto);
        assertEquals(800L, leer(null, "Recibiste S/ 8.00 de María López. Tu saldo es S/ 120.00").monto);
    }

    @Test
    public void usaElTituloComoNombreSiElTextoEmpiezaConTeEnvio() {
        YapeParser.Resultado r = leer("Rosa Pérez", "Te envió un pago por S/ 12.50");
        assertNotNull(r);
        assertEquals("ok", r.estado);
        assertEquals("Rosa Pérez", r.nombre);
        assertNull(leer("Confirmación de Pago", "Te envió un pago por S/ 12.50").nombre);
    }

    @Test
    public void unApellidoQueTerminaEnTeNoEsUnPago() {
        // "Puente envió" contiene "te envió": no por eso es un pago recibido.
        YapeParser.Resultado r = leer(null, "Juan Puente envió S/ 20.00");
        assertNotNull(r);
        assertEquals("dudoso", r.estado);
    }

    @Test
    public void descartaUnaSolicitudDePago() {
        assertNull(leer("Yape", "Rosa Pérez ha solicitado un pago por S/ 100"));
        assertNull(leer("Solicitud de pago", "Rosa Pérez te envió una solicitud por S/ 100"));
    }

    @Test
    public void descartaUnYapeQueSalio() {
        assertNull(leer(null, "Yapeaste S/ 20 a Bodega"));
        assertNull(leer(null, "Le pagaste S/ 15.00 a Juan"));
        assertNull(leer(null, "Has enviado S/ 15.00 a Juan"));
    }

    @Test
    public void descartaPromociones() {
        assertNull(leer("Yape Promos", "¡Gana S/ 50 con Yape Promos!"));
        assertNull(leer("Yape", "Participa en el sorteo de S/ 1000"));
    }

    @Test
    public void descartaAvisosSinMontoOConMontoCero() {
        assertNull(leer("Yape", "Tienes una nueva notificación"));
        assertNull(leer("Yape", "Rosa te envió S/ 0.00"));
        assertNull(leer(null, null));
    }

    @Test
    public void marcaComoDudosoLoQueTraeMontoPeroNoDiceQueTePagaron() {
        YapeParser.Resultado r = leer("Yape", "Movimiento S/ 30.00");
        assertNotNull(r);
        assertEquals("dudoso", r.estado);
        assertEquals(3000L, r.monto);
    }

    @Test
    public void elIdDeUnAvisoEsSiempreElMismo() {
        String clave = "0|com.bcp.innovacxion.yapeapp|7|null|10234";
        String id = YapeParser.idEvento(clave, 1000L, "texto");
        assertEquals(id, YapeParser.idEvento(clave, 1000L, "texto"));
        assertNotEquals(id, YapeParser.idEvento(clave, 2000L, "texto"));
        assertNotEquals(id, YapeParser.idEvento(clave, 1000L, "otro texto"));
        assertTrue(id, id.matches("[0-9a-f]{32}"));
    }
}
