# zygisk-detach

Detaches installed apps from Play Store against its aggressive updating policy which ignores the auto-update option user sets.

This personal fork pairs the `zygisk-detach` module, CLI, and Zygisk hook by **j-hc** with a **MIUix WebUI** by **yahyakhan0**.

### How
Hooks `libbinder` with Zygisk.

### Usage
* Enable Zygisk in Magisk **or flash a Zygisk module if you are on KernelSU**
* Flash the `zygisk-detach` module from [yahyakhan0/zygisk-detach Releases](https://github.com/yahyakhan0/zygisk-detach/releases/latest)
* Reboot
* Run the CLI: `detach` (or `su -c /data/adb/modules/zygisk-detach/detach` if you are not using Termux)  
	or use the MIUix WebUI if you are on KernelSU  
	or use `zygisk-detach-app` (by j-hc) if you don't want to use the terminal
* Select apps you wish to detach. Changes are applied immediately, no need to reboot.

### Credits
* **j-hc** — original `zygisk-detach` module, Rust CLI, and Zygisk binder hook
* **yahyakhan0** — MIUix WebUI and personal fork maintenance ([yahyakhan0/zygisk-detach](https://github.com/yahyakhan0/zygisk-detach))

### Note
Another way to automatically detach any apps upon flashing the module is to put a `detach.txt` with the package names inside the module zip and the apps will be detached without using the CLI once the module is flashed.  
An example of the `detach.txt` that should go in the `zygisk-detach` zip:
```
com.app1
org.app2
```
