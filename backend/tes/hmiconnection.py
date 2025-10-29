from pymodbus.client.sync import ModbusSerialClient
import time

# Konfigurasi koneksi
client = ModbusSerialClient(
    method='rtu',
    port='COM5',
    baudrate=4800,
    parity='N',
    stopbits=1,
    bytesize=8,
    timeout=2
)

# Daftar alamat yang ingin dibaca (format: (unit, address))
registers_to_read = [
    (0, 9),
    (0, 7),
    (0, 3),
    (3, 0),
    (3, 1),
]

if client.connect():
    print("✅ Terhubung ke HMI/PLC — mulai baca data...\n")

    try:
        while True:
            print("📖 Pembacaan data Modbus:")
            for unit, addr in registers_to_read:
                result = client.read_holding_registers(address=addr, count=1, unit=unit)
                if not result.isError():
                    print(f"  4x-{unit}#{addr}  →  {result.registers[0]}")
                else:
                    print(f"  4x-{unit}#{addr}  →  Gagal baca ({result})")
            print("-" * 40)
            time.sleep(1)  # delay 1 detik
    except KeyboardInterrupt:
        print("\n❌ Dihentikan oleh user.")
else:
    print("❌ Gagal konek ke port COM5")

client.close()
