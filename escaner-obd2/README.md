# Escáner OBD2 (ELM327 USB)

Aplicación web para diagnosticar vehículos desde el computador con un adaptador **ELM327 USB**.
No requiere instalación: es un solo archivo `index.html` que usa **Web Serial** de Chrome/Edge.

## Funciones
- **Datos en vivo**: RPM, velocidad, temperaturas, carga, acelerador, MAF, MAP, ajustes de combustible, voltaje, etc.
- **Grabar y exportar a CSV** (abre en Excel).
- **Códigos de falla** confirmados, pendientes y permanentes, con descripción en español.
- **Borrar códigos** (apaga la luz Check Engine).
- **Vehículo**: VIN, protocolo, voltaje de batería y **monitores de preparación** (útil antes de la revisión técnica).
- **Consola** para enviar comandos AT / OBD manualmente.
- **Modo demo** para probar sin auto.

## Uso en Windows
1. Instala el driver del adaptador si Windows no lo reconoce (chip **CH340** o **FTDI**). Debe aparecer como *Puerto COM* en el Administrador de dispositivos.
2. Enchufa el ELM327 al conector OBD2 del auto (bajo el volante) y pon la llave en **ON** o enciende el motor.
3. Abre `index.html` con **Google Chrome** o **Microsoft Edge** (doble clic o arrastrar al navegador).
4. Presiona **Conectar adaptador** y elige el puerto COM.

Si el botón de conexión no funciona al abrir el archivo directamente, sírvelo localmente:
```
cd escaner-obd2
python -m http.server 8000
```
y abre http://localhost:8000 en Chrome.

## Limitaciones
- OBD2 genérico cubre motor y emisiones (autos bencineros desde ~2001 y diésel desde ~2004 en Chile/Europa, 1996 en EE.UU.). ABS, airbag, carrocería, etc. usan protocolos propios de cada marca.
- Algunos clones baratos "v2.1" no implementan todos los comandos.
