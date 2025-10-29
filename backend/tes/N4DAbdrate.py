from pymodbus.client.sync import ModbusSerialClient

# 1. Buat client
client = ModbusSerialClient(
    method='rtu',
    port='COM6',      # ganti sesuai port RS485
    baudrate=9600,    # harus sesuai baudrate awal sensor
    stopbits=1,
    parity='N',
    bytesize=8,
    timeout=2
)

# 2. Connect ke device
if not client.connect():
    print("Gagal koneksi ke sensor di COM6")
    exit()

# 3. Baca register baudrate (0x000F, 1 register)
slave_id = 1  # coba slave ID 1 dulu, nanti bisa loop untuk cek semua
register_address = 0x000F
read_count = 1

try:
    result = client.read_holding_registers(register_address, read_count, unit=slave_id)
    if result.isError():
        print(f"Slave ID {slave_id} tidak merespons atau register error")
    else:
        raw_value = result.registers[0]
        baudrate_dict = {0:1200, 1:2400, 2:4800, 3:9600, 4:19200}
        current_baud = baudrate_dict.get(raw_value, f"Unknown ({raw_value})")
        print(f"Slave ID {slave_id}: Baudrate sekarang = {current_baud} bps")
except Exception as e:
    print("Error:", e)

# 4. Tutup koneksi
client.close()
