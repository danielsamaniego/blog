**I got my Jetour Dashing’s screen working again and kept its original head unit and Android installation.** The screen stayed black, though the camera could still show a picture for a few seconds. I found that Android couldn’t read the space where it keeps apps and settings. I made a backup, repaired a copy, and applied the changes to the car.

If your Dashing behaves the same way, start with the symptoms and the first checks below. I then walk through how I confirmed the fault with a Windows PC and what I did with the copy.

<nav class="article-contents" aria-label="In this post">
  <strong>In this post</strong>
  <ol>
    <li><a href="#symptoms">What happened to my Dashing</a></li>
    <li><a href="#first-checks">What I checked before replacing parts</a></li>
    <li><a href="#other-cases">What I found in other Dashing reports</a></li>
    <li><a href="#diagnosis">Read-only diagnosis in Windows</a></li>
    <li><a href="#backup">Backing up the partition and repairing a copy</a></li>
    <li><a href="#result">How I confirmed the repair</a></li>
    <li><a href="#alternatives">What I would have tried next</a></li>
  </ol>
</nav>

<h2 id="symptoms">1. What happened to my Dashing</h2>

Mine is a **2024 Jetour Dashing MT II 1.5 manual from Ecuador** with a 12.8-inch center screen. The problem showed up after the battery went flat and I jump-started the car. That was the order of events. I never established what caused the corruption.

- With the ignition on, the screen stayed black with a faint backlight. The radio, the steering wheel’s media controls, and the on-screen climate controls stopped responding.
- When I started the car, both shifting into reverse and using a turn signal could bring up **live camera video for a few seconds**. Even close to an hour after that apparent startup, the first activation could briefly bring the picture back. Later attempts left the screen black until the next ignition cycle. I couldn’t tell whether using reverse first would also use up that chance for the turn signal.
- After restarting the head unit, I saw **up to three flashes** lasting half a second to a second, like static on an old TV. Then the screen went black. The flashes looked different from the camera video.

My theory was that the camera could send video directly to the screen before the Android interface came up. Once that path handed control over to Android, the system couldn’t show the camera view and the screen stayed black until the next restart. I couldn’t verify that handoff on my Dashing’s head unit. Android Automotive documents that the rear camera can display video before the interface loads. On my unit, the logs did show the F2FS error and the failure to mount `/data`. [Android Automotive boot documentation](https://source.android.com/docs/automotive/power/boot_time)

<h2 id="first-checks">2. What I checked before replacing parts</h2>

The accessible external fuses were reported good. Disconnecting the battery for about an hour and restarting the head unit with the hazard lights, brake pedal, and both steering-wheel controls didn’t fix it. I used that combination to restart the head unit. The user data stayed in place. Check the instructions for your version before trying it. [Jetour service bulletin PIB-EL-2023-005, page 8](https://chats.chinamobil.ru/files/jetour-dashing/applicationpdf/PIB_EL_2023_005_%D0%A1%D0%B0%D0%BC%D0%BE%D0%BF%D1%80%D0%BE%D0%B8%D0%B7%D0%B2%D0%BE%D0%BB%D1%8C%D0%BD%D0%BE%D0%B5_%D0%B2%D0%BA%D0%BB%D1%8E%D1%87%D0%B5%D0%BD%D0%B8%D0%B5_%D1%80%D0%B5%D1%86%D0%B8%D1%80%D0%BA%D1%83%D0%BB%D1%8F%D1%86%D0%B8%D0%B8.pdf#page=8)

If diagnostics confirm the same F2FS filesystem error when Android tries to open `/data`, the **CE and CF** variants follow the same recovery process. In my case, I recovered the original module with the console and head unit still in place.

If you take the car in, ask the shop to scan the head unit directly. The scanner may list it as **IHU** or **FIHU**. Under **Version Information**, look for the full part number, hardware revision, Android build, and the firmware version of the unit’s microcontroller (**MCU**). If the scanner can’t reach the unit, ask for the exact error and have the service department look up the replacement by VIN. With the panel and cameras completely dark, have them check the fuses, power, and ground for your version. [Jetour Ecuador service](https://www.jetourecuador.com/posventa)

<h2 id="other-cases">3. What I found in other Dashing reports</h2>

### What a USB-to-TTL adapter is

A **USB-to-TTL adapter** is usually a small board or cable with a USB connector on one end and pins on the other. It lets a computer communicate with an electronic board, for example to read its diagnostic messages. It converts USB data into serial (UART) signals that go out through **TX** and come in through **RX**. “TTL” refers to the voltage levels of those signals.

The **CP2102** from Silicon Labs and the **FT232RL** from FTDI are chips that do that conversion. The chip is built into the adapter you plug in. [CP2102, Silicon Labs](https://www.silabs.com/interface/usb-bridges/classic/device.cp2102) · [FT232RL, FTDI](https://ftdichip.com/products/ft232rl/)

I looked into these adapters because other owners had used them to try to regain access to the head unit from a PC. Their reports on Drive2 and Telegram matched parts of my case. Some messages require access to the group.

- **Oleg** reported bringing back a 2023 Dashing 1.5 manual using build 276 after getting the head unit to communicate. His version had two ports in the account, USB and Video. The exact adapter and original cause were left open.
- **Maksim** reported a recovery after the unit got stuck in *Phone Service*. Disconnecting the battery only reset his clock. His issue followed changes to Android settings and adding a pattern lock.
- **CP2102 adapter.** Another owner said Windows recognized his adapter, but the Dashing never appeared.
- **Valera** said his screen lit up for about one second after a jump-start and went dark again. He reported getting it back with a manual restart. [Valera’s follow-up](https://t.me/DasingAvto/93037/483498)
- I found two reports with [a few seconds of camera video](https://t.me/DasingAvto/30006/376623) or [a picture on the turn signal](https://t.me/DasingAvto/30006/398557). I found no confirmed cause or repair for either.

Plugging in the data cable alone hadn’t made the head unit appear in Windows. Windows recognized the **CP2102** adapter when I plugged it directly into the PC. The Jetour itself still didn’t show up. With the **USB-C FTDI adapter**, Windows eventually detected the unit. I set the adapter’s selector to **5 V** and plugged it into the **Multimedia USB data port** under the center armrest. The camera USB port is next to it. I left the TTL pins disconnected. After a few seconds, I removed the adapter and plugged the PC’s data cable into **that same USB data port**. That was the setting I used on my adapter. The marking on the chip was left unverified. A reaction to the adapter’s USB identity could explain the difference from the CP2102, but I couldn’t confirm the unit’s internal rule. Once Windows detected the Jetour, I could use **ADB**, the tool that lets a PC communicate with Android and read its boot messages.

<h2 id="diagnosis">4. Read-only diagnosis in Windows</h2>

Two separate issues looked the same from the ADB client. Windows first had to detect the Jetour over USB. Then the Windows ADB server had to start and use the local user profile. My restricted session couldn’t create `.android`. A regular PowerShell session under the same user could start the server. I used port 5038 in that session. The default is 5037, and switching ports alone won’t fix profile permissions.

With the car parked and an enabled, authorized ADB connection for your unit, install Android’s Platform Tools. Compare what Windows sees before and after plugging in the data cable. Distinguish the head unit from the adapter and other USB devices. `unauthorized` means authorization is missing. `offline` means there’s no working session yet. With `device`, you can continue with the read-only checks. [Android Platform Tools](https://developer.android.com/tools/releases/platform-tools) · [ADB](https://developer.android.com/tools/adb) · [Windows PnPUtil](https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/pnputil-command-syntax)

```powershell
adb version
pnputil /enum-devices /connected /bus USB /ids /interfaces
adb devices -l

$unit = 'YOUR_JETOUR_ADB_SERIAL'
adb -s $unit shell getprop ro.product.model
adb -s $unit shell getprop ro.build.version.release
adb -s $unit shell getprop ro.build.version.incremental
adb -s $unit shell getprop sys.boot_completed
adb -s $unit shell ps -A | Select-String 'zygote|system_server|surfaceflinger|vold'
adb -s $unit shell cat /proc/mounts | Select-String ' /data '
adb -s $unit shell readlink -f /dev/block/bootdevice/by-name/userdata
adb -s $unit shell cat /vendor/etc/fstab.qcom | Select-String ' /data '
adb -s $unit shell dmesg | Select-String 'SIT is corrupted|F2FS|ufs|I/O error'
```

Replace the placeholder with the serial shown for your unit. If your local server runs on another port, use `adb -P PORT` consistently. The `fstab` location and access to the log vary by build and vendor. If a read is restricted, include that result when you ask the shop for the boot log.

When I queried the head unit through ADB, Android returned **X50** as its model (`ro.product.model`). It was a **Tinnove/Wutong** head unit with a **Qualcomm SA6155P**, running **Android 9, build 254**, with MCU version **`V 075.21.009`**. After almost 13 minutes, `sys.boot_completed` was still blank. `SurfaceFlinger` responded, while `zygote` and `system_server` were absent. `userdata` mapped to `/dev/block/sda10` and was configured as F2FS with `fileencryption=ice`. `/data` remained unmounted. The boot log showed:

```text
F2FS-fs (sda10): SIT is corrupted node# 53572 vs 53567
F2FS-fs (sda10): Failed to initialize F2FS segment manager
```

One of the tables in F2FS, the Segment Information Table (SIT), tracks which blocks in each segment are in use. Its metadata and counters disagreed, and the volume failed to mount. The boot-time checker ran, but the error returned. I found no I/O errors or UFS resets in the available log, and I didn’t get a wear reading from the storage. The data remained encrypted throughout the repair. [F2FS on-disk structures](https://docs.kernel.org/filesystems/f2fs.html) · [Android file-based encryption](https://source.android.com/docs/security/features/encryption/file-based)

<h2 id="backup">5. Backing up the partition and repairing a copy</h2>

### Backup and working copy in Windows

First, I saved a complete copy of the space Android uses for apps and settings. I kept that backup and used a separate copy to test the repair.

With the console still fitted, my authorized ADB connection let me read the boot log. To make the backup, I put the head unit into **EDL**, a Qualcomm service mode that lets a PC read its memory over USB. In Windows I used **QDL 2.9.1** and the **Qualcomm QDLoader 9008** driver. The service loader was a Firehose DDR program from the 276 kit that my unit accepted. The full kit’s manifests included writes to `userdata`, so I used the loader for the backup and later the targeted repair. Build 276 was never installed. [Qualcomm QDL 2.9.1](https://github.com/qualcomm/qdl/releases/tag/v2.9.1)

I checked the **partition table (GPT)**, which lists where each area of the storage starts and how large it is. On my unit, the data partition (`userdata`) was on UFS storage with **4,096-byte logical sectors**. The backup measured **39,713,714,176 bytes (39.71 GB)**. In Windows I checked the size and saved the file’s SHA-256, a digital fingerprint I could use to verify that a copy contained the same data. [GPT structures in TianoCore’s UEFI implementation](https://github.com/tianocore/edk2/blob/master/MdePkg/Include/Uefi/UefiGpt.h)

To follow the same workflow on one Windows PC, save the GPT capture, backup, and tools in `C:\Jetour`. Allow enough space for the original, a full working copy, and Docker. My two images together would take nearly 80 GB. Keep the original and verify the copy’s SHA-256 before repairing it. The [Markdown manual](#download-manual) has the PowerShell commands.

### Simulate, repair, and verify the copy

The first dry run assumed 512-byte sectors. The GPT and both superblocks on my image showed **4,096 bytes**. With the copy attached to a loop device using that size, the dry run reproduced the SIT and free-segment-count inconsistencies. Use the sector size verified for your own unit. [losetup manual](https://github.com/util-linux/util-linux/blob/master/sys-utils/losetup.8.adoc)

On Windows, enable **WSL 2** in Docker Desktop and use Linux containers. Download the <a href="/recursos/jetour-dashing/Dockerfile.txt" download>Dockerfile</a> and the <a href="/recursos/jetour-dashing/f2fs-clon.sh" download>F2FS checking script</a>. The manual shows how to run the dry run, repair, and second check from PowerShell. A WSL 2 distribution can also work if it supports loop devices with your image’s geometry and has `f2fs-tools`. [Docker Desktop with WSL 2](https://docs.docker.com/desktop/features/wsl/)

The repair pass corrected the inconsistencies and returned exit code 1. The second check returned 0. Linux mounted the clone **read-only** with `ro,norecovery`. That verified the filesystem structure on the clone. I still had to test it with the vehicle’s kernel and encryption.

Comparing the repaired copy to the original showed **22 changed blocks of 4 KiB across 14 ranges**, or **88 KiB of raw changes**. The working ZIP came to about **23 KB**. I applied those changes to a second copy and checked that it reconstructed the repaired image. For another unit, read its GPT, create a backup, and calculate the changes from that file.

With <a href="/recursos/jetour-dashing/jetour_delta.py" download>jetour_delta.py</a>, run `gpt` to check the CRCs of your unit’s GPT capture and read the `userdata` geometry. Run `crear` with that GPT, the original backup, and the repaired copy to make a new ZIP. Use `verificar` with the same inputs to check the ranges and their SHA-256 hashes. The script works with local files. The commands are in the <a id="download-manual" href="/recursos/jetour-dashing/README.md" download="jetour-dashing-recuperacion.md">Spanish recovery manual in Markdown</a>.

The <a href="/recursos/jetour-dashing/manual-tecnico-completo.md" download>full technical manual in Markdown (Spanish)</a> goes into more detail on the diagnostics, F2FS geometry, and the tools I investigated.

<h2 id="result">6. How I confirmed the repair</h2>

For the final verification, QDL in Windows read the affected ranges again and checked them against the original backup. The first **21 sectors were written before the header block**. All 22 were then read back and checked by SHA-256 against the repaired copy before leaving EDL.

I waited **45 seconds** and ADB didn’t reappear. I confirmed the fix at the car when the screen came back. I kept the original module, **build 254**, and **MCU `V 075.21.009`**. I didn’t make an inventory of every app, setting, and license after the repair or document an individual test of each camera and control.

If your screen comes back, keep the car parked and test the next ignition cycle, the rear camera and turn signals where fitted, the touchscreen, audio, steering-wheel controls, and climate control. Write down the build and MCU version shown by the unit. If the failure returns, save the new boot log to compare with the first one.

<h2 id="alternatives">7. What I would have tried next</h2>

1. **Reset user data through the original recovery.** I would first have verified which partitions it erases and whether my unit offers the appropriate reset option. I would only have gone ahead after considering the loss of data, settings, and keys. A raw backup alone doesn’t guarantee access to the data after the encryption keys change. [Recovery on A/B Android devices](https://source.android.com/docs/core/architecture/partitions/ramdisk-partitions)
2. **Find an exact build 254 reinstall.** I would have asked Jetour for a verified procedure for my part number, hardware revision, and MCU. The community kits 276 and 279 are different builds. A full reinstall would have been my last software option, with the package and its scope confirmed for my unit.
3. **Return to electrical and hardware diagnostics.** With a completely dark screen and no response from the unit, I would have started with power, ground, and the connectors. If the mount failure came back alongside I/O errors or UFS resets, I would have asked for a storage diagnosis. If Android completed boot but the screen stayed black, an authorized ADB connection and a video check with [scrcpy](https://github.com/Genymobile/scrcpy) could help narrow it down.
4. **Replace the head unit.** I would first confirm the physical label, configuration code, and pairing requirements for the replacement.
