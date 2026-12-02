-- =====================================================================
-- DATOS DE DEMO: préstamos vencidos y activos para la evaluación del miércoles 02/12 (~09:30)
-- No es una migración: no cambia ninguna tabla, solo agrega filas (por eso no va en schema_postgresql.sql).
-- Las horas son de Lima (igual que las que manda Java).
--
--  * 3 VENCIDOS: prestados el martes 01/12 en la tarde y no devueltos (ya pasó su hora límite).
--    Con estos se puede mostrar el estado 'vencido' y registrar una incidencia de retraso (RF06).
--  * 3 ACTIVOS: empiezan el miércoles 02/12 entre 08:15 y 08:40; su hora límite es 3 h después
--    (11:15 a 11:40). Entre las 08:40 y las 11:15 salen como 'activo'; después el sistema los pasa
--    solo a 'vencido'.
--
-- Respeta las reglas del negocio: límite = inicio + 3 h sin pasar de las 20:00, cada préstamo saca
-- 1 ejemplar del stock (y si era el último, el libro pasa a 'prestado'), prestatarios activos y sin
-- sanción. inicio_atencion (TAP) queda NULL: no se inventan tiempos de atención.
-- Se puede volver a ejecutar: si el préstamo ya existe (mismo prestatario, libro y hora), no lo repite
-- ni vuelve a descontar el stock.
-- =====================================================================

WITH datos (id_prestatario, id_encargado, id_libro, fecha_prestamo, estado) AS (
    VALUES
    -- vencidos (martes 01/12)
    (15, 13,  5, TIMESTAMP '2026-12-01 14:00:00', 'vencido'),  -- Lucía Ramírez, El contrato social
    (18, 14, 17, TIMESTAMP '2026-12-01 15:10:00', 'vencido'),  -- Andrés Castillo, Pedro Páramo
    (19,  2, 12, TIMESTAMP '2026-12-01 16:20:00', 'vencido'),  -- Camila Rojas, Breve historia del tiempo
    -- activos (miércoles 02/12)
    (20,  2, 15, TIMESTAMP '2026-12-02 08:15:00', 'activo'),   -- Sebastián Vargas, Crónica de una muerte anunciada
    (17, 13,  2, TIMESTAMP '2026-12-02 08:25:00', 'activo'),   -- Valeria Flores, Core Java Volume I
    ( 3, 14, 14, TIMESTAMP '2026-12-02 08:40:00', 'activo')    -- Juan Estudiante, Don Quijote de la Mancha
),
nuevos AS (
    INSERT INTO prestamo (id_prestatario, id_encargado, id_libro, fecha_prestamo,
                          fecha_devolucion_prevista, ampliado, estado_prestamo)
    SELECT d.id_prestatario, d.id_encargado, d.id_libro, d.fecha_prestamo,
           -- 3 horas, sin pasar de las 20:00 del mismo día
           LEAST(d.fecha_prestamo + INTERVAL '3 hours', DATE_TRUNC('day', d.fecha_prestamo) + INTERVAL '20 hours'),
           FALSE, d.estado
    FROM datos d
    WHERE NOT EXISTS (SELECT 1 FROM prestamo p
                      WHERE p.id_prestatario = d.id_prestatario
                        AND p.id_libro = d.id_libro
                        AND p.fecha_prestamo = d.fecha_prestamo)
    RETURNING id_libro
)
-- cada préstamo nuevo saca un ejemplar; sin ejemplares, el libro queda 'prestado'
UPDATE libro l
SET stock = l.stock - n.cantidad,
    estado_libro = CASE WHEN l.stock - n.cantidad = 0 THEN 'prestado' ELSE l.estado_libro END
FROM (SELECT id_libro, COUNT(*) AS cantidad FROM nuevos GROUP BY id_libro) n
WHERE l.id_libro = n.id_libro;

-- comprobación: los 6 préstamos con su libro y el stock que quedó
SELECT p.id_prestamo, u.nombre || ' ' || u.apellido AS prestatario, l.titulo, l.stock, l.estado_libro,
       p.fecha_prestamo, p.fecha_devolucion_prevista, p.estado_prestamo
FROM prestamo p
JOIN usuario u ON u.id_usuario = p.id_prestatario
JOIN libro l ON l.id_libro = p.id_libro
WHERE p.fecha_prestamo IN ('2026-12-01 14:00', '2026-12-01 15:10', '2026-12-01 16:20',
                           '2026-12-02 08:15', '2026-12-02 08:25', '2026-12-02 08:40')
ORDER BY p.fecha_prestamo;
