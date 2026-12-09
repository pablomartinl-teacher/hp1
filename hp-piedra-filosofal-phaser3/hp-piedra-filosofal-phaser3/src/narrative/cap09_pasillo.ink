// Guion fuente en formato Ink (compatible con inklecate + inkjs)
// Compila con: inklecate -o public/assets/narrative/cap09_pasillo.json src/narrative/cap09_pasillo.ink

VAR door_unlocked = false
VAR portrait_warned = false

=== puerta_tercer_piso ===
{ door_unlocked:
    #speaker:harry
    La cerradura ya está abierta. Tras la madera gruñe el perro de tres cabezas.
    -> DONE
- else:
    #speaker:ron
    ¡Estamos listos! Está cerrada con llave y Filch viene hacia aquí.
    #speaker:hermione
    Apártate, Harry. Usa Alohomora sobre el cerrojo.
    * [Lanzar Alohomora]
        #cast:alohomora
        -> DONE
    * [Retroceder]
        -> DONE
}
