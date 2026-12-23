package pe.mitienda.vendedor;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.junit.Test;

public class AvisoYapeTest {

    private static final String CLAVE = "0|com.bcp.innovacxion.yapeapp|7|null|10123";
    private static final String PAGO = "Yape! Rosa Pérez te envió un pago por S/ 12.50. El cód. de seguridad es: 471";

    private static List<String> lineas(String... textos) {
        return Arrays.asList(textos);
    }

    private static List<String> textos(List<AvisoYape.Pago> pagos) {
        List<String> salida = new ArrayList<>();
        for (AvisoYape.Pago pago : pagos) {
            salida.add(pago.texto);
        }
        return salida;
    }

    @Test
    public void unAvisoSimpleEsUnPagoConSuTitulo() {
        List<AvisoYape.Pago> pagos = AvisoYape.pagos(CLAVE, 1000L, "Confirmación de Pago", PAGO, lineas());
        assertEquals(1, pagos.size());
        assertEquals(PAGO, pagos.get(0).texto);
        assertEquals("Confirmación de Pago", pagos.get(0).titulo);
    }

    @Test
    public void sinTextoIgualQuedaUnPagoParaLeerElTitulo() {
        List<AvisoYape.Pago> pagos = AvisoYape.pagos(CLAVE, 1000L, "Rosa Pérez te envió S/ 5.00", "", lineas());
        assertEquals(1, pagos.size());
        assertEquals("", pagos.get(0).texto);
        assertEquals("Rosa Pérez te envió S/ 5.00", pagos.get(0).titulo);
    }

    @Test
    public void elCodigoEnOtraLineaNoSePierde() {
        List<AvisoYape.Pago> pagos = AvisoYape.pagos(CLAVE, 1000L, "Yape",
                "Rosa Pérez te envió un pago por S/ 12.50",
                lineas("Rosa Pérez te envió un pago por S/ 12.50", "El cód. de seguridad es: 471"));
        assertEquals(1, pagos.size());
        assertEquals("Rosa Pérez te envió un pago por S/ 12.50\nEl cód. de seguridad es: 471", pagos.get(0).texto);
    }

    @Test
    public void variasLineasConMontoSonVariosPagosSinElTituloDelResumen() {
        List<AvisoYape.Pago> pagos = AvisoYape.pagos(CLAVE, 1000L, "Recibiste S/ 8.00", "2 pagos nuevos",
                lineas("Rosa Pérez te envió S/ 5.00", "Juan Quispe te envió S/ 3.00"));
        assertEquals(Arrays.asList("Rosa Pérez te envió S/ 5.00", "Juan Quispe te envió S/ 3.00"), textos(pagos));
        assertEquals("", pagos.get(0).titulo);
        assertEquals("", pagos.get(1).titulo);
        assertNotEquals(pagos.get(0).id, pagos.get(1).id);
    }

    @Test
    public void unPagoYaListadoGuardaSuIdCuandoYapeActualizaElAviso() {
        List<AvisoYape.Pago> antes = AvisoYape.pagos(CLAVE, 1000L, "Yape: 2 pagos", "2 pagos nuevos",
                lineas("Rosa Pérez te envió S/ 5.00", "Juan Quispe te envió S/ 3.00"));
        List<AvisoYape.Pago> despues = AvisoYape.pagos(CLAVE, 9000L, "Yape: 3 pagos", "3 pagos nuevos",
                lineas("Rosa Pérez te envió S/ 5.00", "Juan Quispe te envió S/ 3.00", "Ana Torres te envió S/ 5.00"));
        assertEquals(3, despues.size());
        assertEquals(antes.get(0).id, despues.get(0).id);
        assertEquals(antes.get(1).id, despues.get(1).id);
        assertNotEquals(antes.get(0).id, despues.get(2).id);
        assertNotEquals(antes.get(1).id, despues.get(2).id);
    }

    @Test
    public void dosLineasIgualesEnElMismoAvisoSonDosPagos() {
        List<AvisoYape.Pago> pagos = AvisoYape.pagos(CLAVE, 1000L, "Yape", "",
                lineas("Rosa Pérez te envió S/ 1.00", "Rosa Pérez te envió S/ 1.00"));
        assertEquals(2, pagos.size());
        assertNotEquals(pagos.get(0).id, pagos.get(1).id);
    }

    @Test
    public void elMismoAvisoLeidoOtraVezTieneElMismoId() {
        String primera = AvisoYape.pagos(CLAVE, 1000L, "Confirmación de Pago", PAGO, lineas()).get(0).id;
        String segunda = AvisoYape.pagos(CLAVE, 1000L, "Confirmación de Pago", PAGO, lineas()).get(0).id;
        assertEquals(primera, segunda);
    }

    @Test
    public void elMismoTextoEnUnAvisoNuevoEsOtroPago() {
        String primero = AvisoYape.pagos(CLAVE, 1000L, "Yape", "Rosa Pérez te envió S/ 1.00", lineas()).get(0).id;
        String segundo = AvisoYape.pagos(CLAVE, 5000L, "Yape", "Rosa Pérez te envió S/ 1.00", lineas()).get(0).id;
        assertNotEquals(primero, segundo);
    }
}
