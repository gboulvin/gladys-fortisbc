# FortisBC

Consumo de gas natural y electricidad de su cuenta FortisBC (Columbia Británica).

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **FortisBC** y haga clic en **Instalar**. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta FortisBC, y su número de cuenta (figura en la factura). La contraseña se guarda como secreto y nunca se registra. **Probar la conexión** lo comprueba. FortisBC publica el consumo una vez al día, por lo que el intervalo por defecto es de una hora. Fije un límite diario en kWh para activar el disparador _Consumo alto_ (0 lo desactiva).

## Dispositivos

Se crean dos dispositivos: **FortisBC gas natural** y **FortisBC electricidad**. Cada uno ofrece el consumo diario (kWh; el gas se convierte desde gigajulios) y el coste diario (CAD).

## Escenas y paneles

- Disparador **Nueva lectura de consumo**: FortisBC publicó un nuevo día (filtro por energía). Variables: fuel, date, consumption_kwh, cost.
- Disparador **Consumo alto**: un día supera su límite, una vez al día y por energía.
- Acción **Actualizar consumo FortisBC**: lee ahora; salidas gas_kwh, electricity_kwh, date.
- Widget **Consumo FortisBC**: teselas de gas y electricidad en directo, fecha de la última lectura, botón de actualización.

## Conviene saber

Esta integración usa el portal en línea de FortisBC (solo nube, Canadá). FortisBC no ofrece una API pública documentada: si el portal cambia, las lecturas pueden fallar hasta una actualización. No se escribe nada en disco.
