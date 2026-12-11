# Jetour Dashing con pantalla negra — diagnóstico y recuperación de userdata

El **10 de diciembre de 2026** recuperé la pantalla de mi **Jetour Dashing MT II 1.5 manual de 2024**, de Ecuador, con el equipo original de 12,8 pulgadas instalado. La pantalla se quedaba negra y la cámara aún daba imagen por unos segundos. Android tenía problemas para leer el espacio donde guarda las aplicaciones y los ajustes. Hice un respaldo, reparé una copia y apliqué los cambios al carro.

Respaldé en Windows y reparé una copia con `f2fs-tools` en Linux dentro de Docker. Puedes hacer el diagnóstico, el análisis y la verificación desde una sola PC con Windows. Para obtener la captura GPT y el respaldo de tu propia unidad, sigue los pasos con QDL del [manual técnico completo](./manual-tecnico-completo.md). Guarda los archivos en `C:\Jetour` y descarga también [Dockerfile](./Dockerfile.txt), [f2fs-clon.sh](./f2fs-clon.sh) y [jetour_delta.py](./jetour_delta.py).

## Índice

1. [Síntomas y primeras pruebas](#síntomas-y-primeras-pruebas)
2. [Identificación de la unidad y casos comparables](#identificación-de-la-unidad-y-casos-comparables)
3. [Lecturas por USB y ADB](#lecturas-por-usb-y-adb)
4. [Respaldo y geometría](#respaldo-y-geometría)
5. [Simulación y reparación del clon](#simulación-y-reparación-del-clon)
6. [Generar y verificar el delta](#generar-y-verificar-el-delta)
7. [Resultado y alternativas](#resultado-y-alternativas)

## Síntomas y primeras pruebas

La falla apareció después de una descarga de batería y un arranque asistido. No determiné qué causó la corrupción. La pantalla quedaba negra con retroiluminación. Tampoco respondían el audio, los mandos multimedia ni la climatización desde la pantalla.

Al encender el carro, **tanto la reversa como la direccional podían mostrar video real de la cámara durante unos segundos**. Después del arranque aparente, incluso cerca de una hora más tarde, la primera activación todavía podía recuperar la imagen brevemente. Las siguientes quedaban en negro hasta el próximo ciclo. Quedó sin confirmar si accionar primero uno de los dos disparadores consumía también la oportunidad del otro.

Mi teoría era que la cámara podía mandar video a la pantalla por una ruta directa antes de que arrancara la interfaz de Android. En el momento en que esa ruta le cedía el control al sistema, Android no conseguía mostrar la vista y la pantalla se quedaba negra hasta reiniciar. Ese traspaso quedó sin comprobar en la unidad multimedia de mi Dashing. Android Automotive documenta que la cámara de reversa puede mostrar video antes de cargar la interfaz. En mi unidad sí quedaron registrados el error de F2FS y el fallo al montar `/data`. [Documentación de arranque de Android Automotive](https://source.android.com/docs/automotive/power/boot_time)

Se revisaron los fusibles externos accesibles. Desconectar la batería cerca de una hora y reiniciar la multimedia con el contacto, las luces de emergencia, el freno y los mandos del volante no lo resolvió. Tras ese reinicio vi hasta tres destellos de estática, de medio segundo a un segundo cada uno, distintos del video real de la cámara. Consulta el procedimiento de reinicio que corresponda a tu equipo. [Boletín Jetour PIB-EL-2023-005, página 8](https://chats.chinamobil.ru/files/jetour-dashing/applicationpdf/PIB_EL_2023_005_%D0%A1%D0%B0%D0%BC%D0%BE%D0%BF%D1%80%D0%BE%D0%B8%D0%B7%D0%B2%D0%BE%D0%BB%D1%8C%D0%BD%D0%BE%D0%B5_%D0%B2%D0%BA%D0%BB%D1%8E%D1%87%D0%B5%D0%BD%D0%B8%D0%B5_%D1%80%D0%B5%D1%86%D0%B8%D1%80%D0%BA%D1%83%D0%BB%D1%8F%D1%86%D0%B8%D0%B8.pdf#page=8)

## Identificación de la unidad y casos comparables

Antes de abrir la consola o comprar una pieza, pide que lean directamente **IHU/FIHU → Version Information**. Registra el número de parte completo, revisión de hardware, compilación y MCU. Si no hay comunicación, pide el error de la IHU y la confirmación del repuesto por VIN a través del servicio. Si se confirma el mismo fallo de F2FS al montar `/data`, las variantes **CE y CF** siguen el mismo proceso de recuperación. [Posventa de Jetour Ecuador](https://www.jetourecuador.com/posventa)

### Qué es un adaptador USB a TTL

Un **adaptador USB a TTL** suele ser una plaquita o un cable con un conector USB en un extremo y pines en el otro. Se usa en electrónica para que una computadora pueda comunicarse con una placa, por ejemplo, para leer sus mensajes de diagnóstico. Convierte los datos del USB en señales de comunicación serie (UART) que salen por el pin **TX** y entran por **RX**. «TTL» se refiere a los niveles de voltaje de esas señales.

El **CP2102** de Silicon Labs y el **FT232RL** de FTDI son chips que hacen esa conversión. El chip viene montado en el adaptador que se enchufa. [CP2102, Silicon Labs](https://www.silabs.com/interface/usb-bridges/classic/device.cp2102) · [FT232RL, FTDI](https://ftdichip.com/products/ft232rl/)

| Caso | Qué aportó |
| --- | --- |
| Oleg, Dashing 1.5 manual 2023 | Reportó en Drive2 una recuperación con 276 después de lograr comunicación. En su variante mencionó dos puertos, USB y Video. Quedaron abiertos el adaptador exacto y la causa. |
| Maksim, bloqueo en Phone Service | Reportó una recuperación. Venía de cambiar ajustes de Android y poner un patrón. Desconectar la batería solo le reinició el reloj. |
| CP2102 en otro Dashing 1.5 | Windows reconocía el adaptador. El Dashing no aparecía. Observé lo mismo en mi prueba. |
| Valera, después de pasar corriente | La pantalla se iluminaba cerca de un segundo. Reportó que se recuperó con un reinicio manual. [Confirmación en Telegram](https://t.me/DasingAvto/93037/483498) |
| Pantalla negra con cámara | Hubo reportes de imagen breve [cerca del arranque](https://t.me/DasingAvto/30006/376623) y [al activar una direccional](https://t.me/DasingAvto/30006/398557). La causa y el desenlace no quedaron confirmados. |

## Lecturas por USB y ADB

ADB es la herramienta con la que la PC puede comunicarse con Android y consultar sus mensajes de arranque.

Windows detectó el adaptador CP2102 al conectarlo a la PC, pero con ese adaptador no se activó ADB en el Jetour. En la prueba con el FTDI USB-C Windows sí detectó la unidad. Puse el selector del FTDI en **5 V** y lo conecté al **USB de datos (Multimedia)**, debajo del apoyabrazos central, al lado del USB de la cámara. Dejé libres los pines TTL. Tras unos segundos, lo retiré y conecté el cable de datos de la PC al **mismo USB de datos**. La inscripción del chip quedó sin verificar. La identidad USB del accesorio es una posible explicación de la diferencia entre adaptadores. No se comprobó la regla interna.

La enumeración de Windows y el servidor ADB eran dos cosas distintas. Mi sesión restringida no podía crear `.android`. Un PowerShell normal del usuario permitió iniciar el servidor. El puerto 5038 fue una elección local. El predeterminado es 5037. Con el carro estacionado y ADB habilitado y autorizado para tu unidad, identifica el Jetour en Windows antes de usar su serie en los comandos. [ADB](https://developer.android.com/tools/adb) · [Platform Tools](https://developer.android.com/tools/releases/platform-tools) · [PnPUtil](https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/pnputil-command-syntax)

```powershell
adb version
pnputil /enum-devices /connected /bus USB /ids /interfaces
adb devices -l

$unidad = 'SERIAL_ADB_DE_TU_JETOUR'
adb -s $unidad shell getprop ro.product.model
adb -s $unidad shell getprop ro.board.platform
adb -s $unidad shell getprop ro.build.version.release
adb -s $unidad shell getprop ro.build.version.incremental
adb -s $unidad shell getprop sys.boot_completed
adb -s $unidad shell ps -A | Select-String 'zygote|system_server|surfaceflinger|vold'
adb -s $unidad shell cat /proc/mounts | Select-String ' /data '
adb -s $unidad shell readlink -f /dev/block/bootdevice/by-name/userdata
adb -s $unidad shell cat /vendor/etc/fstab.qcom | Select-String ' /data '
adb -s $unidad shell dmesg | Select-String 'SIT is corrupted|F2FS|ufs|I/O error'
```

Al consultar la unidad multimedia por ADB, Android devolvió **X50** en el campo de modelo (`ro.product.model`). La unidad era **Tinnove/Wutong**, con **Qualcomm SA6155P, Android 9, compilación 254 y MCU `V 075.21.009`**. `SurfaceFlinger` respondía, pero `zygote` y `system_server` no aparecían y `sys.boot_completed` seguía vacío. `userdata` era `/dev/block/sda10`, F2FS con `fileencryption=ice`. La sesión ADB de diagnóstico permitía consultar el arranque. `/data` no aparecía montada.

```text
F2FS-fs (sda10): SIT is corrupted node# 53572 vs 53567
F2FS-fs (sda10): Failed to initialize F2FS segment manager
```

La SIT mantiene la información de los bloques válidos de cada segmento. El comprobador del arranque se ejecutó y el fallo reapareció. No encontré errores de E/S ni reinicios UFS en el registro disponible. El desgaste físico quedó sin medir. [F2FS en el kernel Linux](https://docs.kernel.org/filesystems/f2fs.html) · [Cifrado por archivos de Android](https://source.android.com/docs/security/features/encryption/file-based)

## Respaldo y geometría

En mi caso se usó QDL 2.9.1 en Windows, con Qualcomm QDLoader 9008 y modo de servicio EDL por USB. La unidad aceptó un cargador Firehose DDR que venía en el kit 276. El kit completo quedó sin instalar. Se respaldaron **39.713.714.176 bytes (39,71 GB)**. Los sectores lógicos de mi unidad eran de **4.096 bytes**. [QDL 2.9.1 de Qualcomm](https://github.com/qualcomm/qdl/releases/tag/v2.9.1)

Pide una **captura GPT primaria** que empiece en el sector cero del LUN y cubra la cabecera primaria y toda su tabla de entradas, además de la **imagen completa de la partición** `userdata`. Son archivos distintos. Anota el LUN y el tamaño lógico de sector de esa lectura. En mi caso la lectura tomó unos 18 minutos. Se guardó como archivo parcial hasta comprobar su tamaño y SHA-256. [Estructuras GPT en la implementación UEFI de TianoCore](https://github.com/tianocore/edk2/blob/master/MdePkg/Include/Uefi/UefiGpt.h)

Guarda la captura y las herramientas en `C:\Jetour`. Reserva espacio para el respaldo, la copia completa y Docker. Con las dimensiones de mi unidad, las dos imágenes suman casi **80 GB**. En los comandos, `userdata-original.img` es el respaldo y `userdata-reparada.img` es la copia de trabajo. Guárdalos con esos nombres o cambia las rutas del ejemplo. Compara el tamaño del respaldo con el que indica la GPT antes de copiarlo.

```powershell
Set-Location C:\Jetour
$original = Join-Path (Get-Location).Path 'userdata-original.img'
$copia = Join-Path (Get-Location).Path 'userdata-reparada.img'

(Get-Item -LiteralPath $original).Length
$hashOriginal = (Get-FileHash -LiteralPath $original -Algorithm SHA256).Hash
$hashOriginal

if (Test-Path -LiteralPath $copia) {
    throw 'Ya existe una copia con ese nombre. Usa otro nombre para una nueva.'
}
Copy-Item -LiteralPath $original -Destination $copia -ErrorAction Stop
$hashCopia = (Get-FileHash -LiteralPath $copia -Algorithm SHA256).Hash
if ($hashCopia -ne $hashOriginal) {
    throw 'La copia no coincide con el respaldo original.'
}
```

## Simulación y reparación del clon

Instala WSL 2 y Docker Desktop. En Docker Desktop activa **Settings → General → Use the WSL 2 based engine** y usa contenedores Linux. `docker info --format '{{.OSType}}'` debe devolver `linux`. Sigue en la misma sesión de PowerShell en `C:\Jetour`. [Instalar WSL](https://learn.microsoft.com/en-us/windows/wsl/install) · [Configurar Docker Desktop con WSL 2](https://docs.docker.com/desktop/features/wsl/)

La primera simulación sobre un archivo regular asumía sectores de 512 bytes y proponía cambiar el superbloque. Los dos superbloques y la GPT de mi unidad indicaban 4.096. Repetí la simulación con un dispositivo *loop* que presentaba el tamaño correcto. En Debian 1.16.0 usé `--dry-run` y `-q 1` en la reparación. Indica los bytes por sector de tu propia unidad. [Manual de losetup](https://github.com/util-linux/util-linux/blob/master/sys-utils/losetup.8.adoc) · [Manual de fsck.f2fs](https://manpages.debian.org/trixie/f2fs-tools/fsck.f2fs.8.en.html)

El contenedor recibe la copia de trabajo con permiso de escritura y el script de comprobación en solo lectura. La carpeta `contenedor` se usa para construir la imagen Linux con los archivos de Docker.

```powershell
$sector = [int](Read-Host 'Tamaño lógico de sector en bytes (512 o 4096)')
if ($sector -notin (512, 4096)) { throw 'Revisa el tamaño lógico de la GPT.' }

$scriptF2fs = (Resolve-Path -LiteralPath .\f2fs-clon.sh).Path
New-Item -ItemType Directory -Force -Path .\contenedor | Out-Null
Copy-Item -LiteralPath .\Dockerfile.txt -Destination .\contenedor\Dockerfile -ErrorAction Stop
docker build --tag jetour-f2fs .\contenedor
if ($LASTEXITCODE -ne 0) { throw 'Falló la construcción del contenedor.' }

function Invoke-F2fs {
    param([ValidateSet('simular', 'reparar', 'comprobar')][string]$Paso)

    $dockerArgs = @(
        'run', '--rm', '--network', 'none', '--read-only'
        '--cap-drop', 'ALL', '--cap-add', 'MKNOD', '--cap-add', 'SYS_ADMIN'
        '--security-opt', 'no-new-privileges'
        '--device-cgroup-rule', 'c 10:237 rwm', '--device-cgroup-rule', 'b 7:* rwm'
        '--tmpfs', '/jetour-validation:nodev,nosuid,noexec'
        '--mount', "type=bind,source=$copia,target=/userdata.img"
        '--mount', "type=bind,source=$scriptF2fs,target=/f2fs-clon.sh,readonly"
        'jetour-f2fs', 'sh', '/f2fs-clon.sh', $Paso, "$sector"
    )
    docker @dockerArgs
}

Invoke-F2fs simular
```

El mensaje `Clon presentado como…` debe mostrar la geometría esperada. Si no aparece, revisa la configuración de Docker y el soporte de dispositivos *loop* antes de continuar. Si la simulación confirma la geometría y reproduce errores de F2FS del mismo tipo, repara **solo la copia**. Ejecuta la comprobación posterior aunque la primera pasada ya informe correcciones.

```powershell
Invoke-F2fs reparar
Invoke-F2fs comprobar
Get-FileHash -LiteralPath $copia -Algorithm SHA256
```

Si prefieres trabajar directamente en una distribución de WSL 2, la carpeta de Windows se ve como `/mnt/c/Jetour`. Usa una distribución que disponga de `f2fs-tools` y pueda exponer la copia como dispositivo *loop* con sectores de 4 KiB si esa es la geometría verificada. [Acceso de WSL a los archivos de Windows](https://learn.microsoft.com/en-us/windows/wsl/filesystems)

La simulación localizó inconsistencias en la SIT y en el conteo de segmentos libres. En mi caso la pasada de reparación terminó con código 1 y la comprobación posterior, ejecutada por separado, terminó con código 0. Linux montó el clon como F2FS en solo lectura con `ro,norecovery`. Después quedaba comprobar el arranque real con el kernel de la unidad y su cifrado.

## Generar y verificar el delta

El [script jetour_delta.py](./jetour_delta.py) usa Python 3.10 o posterior y opera sobre archivos locales:

- `gpt` valida los CRC32 y muestra la geometría de la partición y el tamaño que deben tener las dos imágenes.
- `crear` compara ambos archivos sector por sector, agrupa cambios consecutivos y escribe un ZIP nuevo con un manifiesto y los binarios originales y reparados de cada rango.
- `verificar` valida la geometría, los límites, el tamaño y el SHA-256 de cada rango. Si indicas ambas imágenes, compara los bytes de esos rangos contra las dos. Para verificar también los tramos sin cambios, calcula aparte el SHA-256 completo de cada imagen y compáralo con el que informó `crear`.

Usa Python 3.10 o posterior en Windows. Desde el mismo PowerShell, coloca la captura en `C:\Jetour\gpt-primaria.bin` e indica el LUN que reportó el servicio. `$sector`, `$original` y `$copia` vienen de los pasos anteriores. La salida es un ZIP nuevo.

```powershell
$lun = [int](Read-Host 'LUN al que pertenece la captura')
$delta = Join-Path (Get-Location).Path 'mi-delta.zip'
$gptArgs = @('--gpt', '.\gpt-primaria.bin', '--lun', "$lun", '--sector', "$sector", '--particion', 'userdata')
$imagenes = @('--original', $original, '--reparada', $copia)

python .\jetour_delta.py gpt @gptArgs
python .\jetour_delta.py crear @gptArgs @imagenes --salida $delta
python .\jetour_delta.py verificar --zip $delta @gptArgs @imagenes
```

En mi caso hubo **22 sectores de 4 KiB en 14 rangos**, con **90.112 bytes (88 KiB)** por cada lado del delta y **23.049 bytes** en el ZIP. También reconstruí la imagen reparada sobre un segundo clon y comprobé su coincidencia. Conserva tu ZIP con la misma privacidad que el respaldo, porque contiene bytes de la unidad.

## Resultado y alternativas

Para la verificación final, QDL en Windows releyó los rangos de la unidad y los cotejó con el respaldo. Primero se repararon 21 sectores y al final el bloque de la cabecera. Antes de salir de EDL se volvieron a leer los 22 y se compararon por tamaño y SHA-256 con el lado reparado. ADB no reapareció durante los siguientes 45 segundos. Confirmé que funcionaba por la pantalla, en el carro. Se conservaron el módulo original, la compilación **254** y la **MCU `V 075.21.009`**. No hice un inventario posterior de cada app, ajuste o función.

Si recuperas la pantalla, prueba con el carro estacionado el siguiente ciclo de encendido, audio, táctil, mandos, climatización y cámaras. Si vuelve a fallar, conserva el registro nuevo para compararlo con el primero.

- **Recovery original.** Habría confirmado qué particiones borra antes de recrear `/data`. La pérdida de ajustes y las claves de cifrado importan incluso si conservas una imagen cruda. [Recovery en Android A/B](https://source.android.com/docs/core/architecture/partitions/ramdisk-partitions)
- **Reinstalación de la compilación 254 exacta.** Habría confirmado con Jetour el paquete y alcance según número de parte, revisión y MCU. El kit completo quedaba como último recurso. Las compilaciones 276 y 279 se consideraron como antecedentes de otras unidades.
- **Diagnóstico eléctrico y hardware.** Sin pantalla, video o comunicación, revisaría alimentación, masa y conectores según la variante. Si aparecen errores de E/S, de medio o reinicios UFS, pediría diagnóstico del almacenamiento. Si Android completa el arranque y el problema se reduce al video, una sesión ADB autorizada y [scrcpy](https://github.com/Genymobile/scrcpy) pueden ayudar a acotarlo.
- **Reemplazo de la IHU.** Habría confirmado la etiqueta, el código de configuración y el emparejamiento por VIN antes de comprar.
