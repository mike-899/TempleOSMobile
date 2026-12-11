#!/data/data/com.termux/files/usr/bin/bash
# Lanza TempleOS en QEMU + interfaz touch vertical en el navegador.
#   ./templeos.sh          -> arranca desde el disco instalado
#   ./templeos.sh install  -> arranca el ISO con el disco conectado (para instalar)
#   ./templeos.sh live     -> arranca solo el ISO (sin instalar nada)
DIR="$(cd "$(dirname "$0")" && pwd)"
MODE="${1:-disk}"
RAM="${TEMPLE_RAM:-1024}"
WEBPORT=8080; WSPORT=5700

case "$MODE" in
  install) BOOT=(-drive file="$DIR/os/temple.qcow2",format=qcow2,if=ide,index=0 -cdrom "$DIR/os/TempleOS.ISO" -boot d) ;;
  live)    BOOT=(-cdrom "$DIR/os/TempleOS.ISO" -boot d) ;;
  *)       BOOT=(-drive file="$DIR/os/temple.qcow2",format=qcow2,if=ide,index=0 -boot c) ;;
esac

cleanup(){ kill $QPID $HPID 2>/dev/null; }
trap cleanup EXIT INT TERM

# TempleOS es x86_64, ring-0, VGA 640x480 16 colores, PS/2: hardware clasico.
qemu-system-x86_64 -machine pc -cpu max -smp 1 -m "$RAM" \
  "${BOOT[@]}" -vga std -rtc base=localtime \
  -audiodev none,id=snd0 -machine pcspk-audiodev=snd0 \
  -display none -vnc 127.0.0.1:0,websocket=$WSPORT \
  -monitor unix:"$DIR/os/monitor.sock",server,nowait &
QPID=$!

cd "$DIR/web" && python3 -m http.server $WEBPORT --bind 127.0.0.1 >/dev/null 2>&1 &
HPID=$!
sleep 2
URL="http://127.0.0.1:$WEBPORT/?ws=$WSPORT"
echo "[+] TempleOS corriendo. Abrí: $URL"
command -v termux-open-url >/dev/null && termux-open-url "$URL"
wait $QPID
