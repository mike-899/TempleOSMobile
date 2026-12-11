#!/data/data/com.termux/files/usr/bin/bash
# Instalador de TempleOS Mobile para Termux
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
echo "[*] Instalando paquetes de Termux..."
mkdir -p "$PREFIX/../cache/apt/archives/partial"
FREE=$(( $(df -k "$PREFIX" | awk 'NR==2{print $4}') / 1024 ))
[ "$FREE" -lt 1500 ] && echo "[!] Solo tenes ${FREE}MB libres. Libera al menos 1.5GB." && exit 1
pkg update -y
# --no-install-recommends evita clang/llvm/pip (~700MB que no necesitamos)
apt install -y --no-install-recommends qemu-system-x86-64-headless qemu-utils python git curl
apt clean
mkdir -p "$DIR/os"
if [ ! -f "$DIR/os/TempleOS.ISO" ]; then
  echo "[*] Descargando el TempleOS real (templeos.org)..."
  curl -L -o "$DIR/os/TempleOS.ISO" https://templeos.org/Downloads/TempleOS.ISO
fi
if [ ! -d "$DIR/web/novnc" ]; then
  echo "[*] Descargando noVNC (cliente VNC web)..."
  git clone --depth 1 --branch v1.5.0 https://github.com/novnc/noVNC "$DIR/web/novnc"
fi
if [ ! -f "$DIR/os/temple.qcow2" ]; then
  echo "[*] Creando disco duro virtual de 2GB..."
  qemu-img create -f qcow2 "$DIR/os/temple.qcow2" 2G
fi
chmod +x "$DIR/templeos.sh"
echo "[+] Listo. Ejecutá: ./templeos.sh install   (primera vez)"
echo "    Después:        ./templeos.sh"
