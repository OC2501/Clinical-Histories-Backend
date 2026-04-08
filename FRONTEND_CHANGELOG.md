# 📄 Backend Changelog & Breaking Changes (Marzo 2026)

Este documento detalla los cambios rupturistas en la API que el equipo de Frontend debe ajustar en la aplicación.

## 🔴 Cambios Críticos (Breaking Changes)

### 1. Relación User -> DoctorProfile
*   **Antes:** `doctorProfile` era un arreglo (`UserEntity.doctorProfile: DoctorEntity[]`).
*   **Ahora:** Es una relación 1 a 1 (`UserEntity.doctorProfile: DoctorEntity`).
*   **Ajuste Requerido:** En lugar de `user.doctorProfile[0]?.id`, ahora debes usar simplemente `user.doctorProfile?.id`.

### 2. Respuestas de `PATCH` (Update) y `DELETE` (Remove)
*   **Antes:** Devolvían un objeto de TypeORM: `{ affected: 1, raw: [] }`.
*   **Ahora:** Devolvían la **entidad completa** actualizada o el objeto eliminado.
*   **Ajuste Requerido:** Si tu lógica dependía de la propiedad `affected`, cámbiala para verificar que el objeto devuelto no sea nulo o simplemente que el status de la petición sea `200 OK`.

### 3. Reducción de Carga de Datos en `findAll`
*   **Cambio:** Los endpoints de listado general (ej: `GET /api/doctor`) ya no traen por defecto relaciones pesadas (como citas, historias o plantillas) para mejorar la velocidad.
*   **Ajuste Requerido:** Si necesitas el detalle completo con todas sus relaciones, utiliza el endpoint de detalle unitario: `GET /api/doctor/:id`.

## 🟡 Cambios en la Estructura de Errores
Hemos estandarizado los errores con un filtro global. Todas las excepciones seguirán este formato:
```json
{
  "statusCode": 404,
  "timestamp": "2026-03-19T...",
  "path": "/api/...",
  "error": "Not Found",
  "message": "Mensaje detallado del error"
}
```
**Ajuste Requerido:** Asegúrate de capturar el error desde `response.data.message`.

## 🟢 Mejoras en Seguridad (Multitenancy)
*   **Visibilidad de Pacientes:** Los doctores ahora ven correctamente tanto los pacientes que crearon como los que tienen asignados.
*   **Control Admin:** Los administradores ahora tienen acceso global garantizado a todos los recursos sin filtros de propiedad.

---
Para más detalles, consulta el Swagger UI en `/docs`.
