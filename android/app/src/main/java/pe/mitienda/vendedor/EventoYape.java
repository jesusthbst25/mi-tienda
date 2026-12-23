package pe.mitienda.vendedor;

/** Un Yape que llegó al celular. El monto va en céntimos; "crudo" es el aviso tal como vino. */
public final class EventoYape {

    public final String id;
    public final long at;
    public final long monto;
    public final String nombre;
    public final String codigo;
    public final String estado;
    public final String crudo;
    /** true cuando la pantalla ya lo recibió y lo guardó. */
    public boolean entregado;

    public EventoYape(String id, long at, long monto, String nombre, String codigo, String estado, String crudo) {
        this.id = id;
        this.at = at;
        this.monto = monto;
        this.nombre = nombre;
        this.codigo = codigo;
        this.estado = estado;
        this.crudo = crudo;
    }
}
