from pymodbus.client.sync import ModbusSerialClient

client = ModbusSerialClient(
    method='rtu',
    port='COM5',
    baudrate=4800,
    parity='N',
    stopbits=1,
    bytesize=8,
    timeout=1
)

if client.connect():
    print("Terhubung ke sensor turbidity (ID 1)")

    # Write register 07D0 (decimal 2000) dengan nilai 3
    result = client.write_register(address=2000, value=3, unit=1)

    if not result.isError():
        print("Berhasil ubah ID jadi 3 (restart sensor untuk aktif)")
    else:
        print("Gagal ubah ID:", result)
else:
    print("Gagal konek ke sensor")

client.close()
