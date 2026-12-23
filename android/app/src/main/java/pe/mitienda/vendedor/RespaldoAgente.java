package pe.mitienda.vendedor;

import android.app.backup.BackupAgent;
import android.app.backup.BackupDataInput;
import android.app.backup.BackupDataOutput;
import android.app.backup.FullBackupDataOutput;
import android.content.Context;
import android.os.ParcelFileDescriptor;

import java.io.IOException;

/**
 * Android llama aquí cuando sube la copia a la cuenta de Google (de noche, cargando y con wifi).
 * Qué se sube está en res/xml/: solo files/respaldo/. Aquí se anota cuándo fue, para mostrarlo en Ajustes.
 */
public final class RespaldoAgente extends BackupAgent {

    private int vueltas;

    @Override
    public void onFullBackup(FullBackupDataOutput datos) throws IOException {
        super.onFullBackup(datos);
        // La primera vuelta solo mide cuánto pesa; la segunda es la que sube.
        vueltas++;
        if (vueltas > 1) {
            getSharedPreferences(Respaldo.PREFERENCIAS, Context.MODE_PRIVATE)
                    .edit().putLong("google", System.currentTimeMillis()).commit();
        }
    }

    @Override
    public void onBackup(ParcelFileDescriptor antes, BackupDataOutput datos, ParcelFileDescriptor despues) {
        // Solo se usa la copia de archivos completos.
    }

    @Override
    public void onRestore(BackupDataInput datos, int version, ParcelFileDescriptor despues) {
        // Solo se usa la copia de archivos completos.
    }
}
