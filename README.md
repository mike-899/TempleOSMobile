# TempleOS Mobile

El **TempleOS V5.03 real** (ISO oficial de templeos.org, sin modificar) corriendo en
QEMU dentro de Termux, con una interfaz touch vertical en el navegador del celular.

## Instalación (Termux)
```bash
pkg install git
git clone https://github.com/mike-899/TempleOSMobile && cd TempleOSMobile
bash install.sh
./templeos.sh install   # primera vez: responder 'y' para instalar al disco
./templeos.sh           # después: arranca desde el disco
./templeos.sh live      # o solo el CD, sin instalar
```
Se abre el navegador en `http://127.0.0.1:8080`. Usá ⛶ para pantalla completa.
RAM: `TEMPLE_RAM=2048 ./templeos.sh`.

## Cómo funciona
```
Dedos -> web/app.js -> WebSocket RFB -> QEMU (VNC) -> PS/2 mouse/teclado -> TempleOS
```
TempleOS solo tiene drivers VGA 640x480 y PS/2. Por eso no se toca el SO: se adapta el
"hardware" que ve. La pantalla 4:3 va arriba y la mitad inferior es control:

| Control | Acción |
|---|---|
| Touchpad: arrastrar | mover cursor |
| Tap / tap 2 dedos | click izq / der |
| Mantener + arrastrar | arrastrar (botón izq.) |
| 2 dedos verticales | rueda |
| 👆 Directo | tocar la pantalla de TempleOS directamente |
| ⌖ Calibrar | resincroniza el cursor (el mouse PS/2 es relativo) |
| ⌨ Texto | teclado del celular |
| Shift/Ctrl/Alt/Win | se enganchan para la siguiente tecla |
| ⇧Esc, C-A-X, F1–F12 | atajos propios de TempleOS |

Tip: agregá la página a la pantalla de inicio (manifest en modo portrait fullscreen).
