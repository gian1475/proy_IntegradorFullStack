package com.alejandria.biblioteca.dto.libro;

import com.alejandria.biblioteca.entity.Autor;

/**
 * Fila de la consulta de UNA tabla (autor): sus cuatro columnas, nada de otra tabla.
 */
public record AutorDTO(
        Integer idAutor,
        String nombre,
        String apellido,
        String nacionalidad
) {
    public static AutorDTO desde(Autor a) {
        return new AutorDTO(a.getIdAutor(), a.getNombre(), a.getApellido(), a.getNacionalidad());
    }
}
