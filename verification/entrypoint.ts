import * as fs from "node:fs/promises"
import * as path from "node:path"
import * as myprocess from "lib/myprocess"

const retryingPromise: <T> ({attempts, ms_in_between}: {attempts: number, ms_in_between: number}, func: () => Promise<T>) => Promise<T> =
  async ({attempts, ms_in_between}, func) => new Promise(async (resolve, reject) => {
    let error: unknown
    for (let n = 1; n <= attempts; n++) {
      try {
        resolve(await func())
        return
      } catch (e) {
        error = e
        if (n == attempts) {
          break
        }
        await new Promise(resolve => setTimeout(resolve, ms_in_between))
      }
    }
    reject(error)
  })

await myprocess.spawn(["limactl", "list"])

const name = "fedora"
if (true) {
  await myprocess.spawn(["limactl", "delete", name, "--force", "--tty=false"])
  await myprocess.spawn(["limactl", "create", "fedora-44.yaml", "--tty=false", "--name", name]),

  await Promise.all([
    myprocess.spawn(["limactl", "start", name, "--tty=false"]),
    retryingPromise(
      { attempts: 60, ms_in_between: 1000 },
      () => myprocess.spawn([
        "limactl", "shell",
        "--tty=false", "--start=false", name,
        "sudo", "sh", "-c",
        `tail -n +0 -F /var/log/cloud-init-output.log | sed '/^cloud-init.*finished/I q'`
      ])
    ),
  ])
}

const out_dir = "temp"
await fs.mkdir(out_dir, {recursive: true})
await fs.writeFile(path.join(out_dir, ".gitignore"), "*")

await myprocess.spawn(["limactl", "screenshot", name, "--output", path.join(out_dir, `${name}-${Date.now()}-cloud-init-finished.png`)])

await retryingPromise(
  { attempts: 10, ms_in_between: 1000 },
  async () => myprocess.spawn(
    ["limactl", "shell", name, "sudo", "tar", "-C", "/usr/share/gnome-shell/extensions", "-xzvf", "-"],
    await fs.readFile("../dist/autoselect-user-at-login@thaibert.com.tgz"),
  ),
)

await retryingPromise(
  { attempts: 10, ms_in_between: 1000 },
  () => myprocess.spawn(
    [
      "limactl",
      "shell",
      name,
      "sudo", "tee", "/etc/dconf/db/gdm.d/99-the-plugin"
    ],
    [
      `[org/gnome/shell]`,
      `enabled-extensions=['autoselect-user-at-login@thaibert.com']`,
    ].map(line => line + "\n").join(""),
  ),
)

await retryingPromise(
  { attempts: 10, ms_in_between: 1000 },
  () => myprocess.spawn(["limactl", "shell", name, "sudo", "dconf", "update"]),
)

await retryingPromise(
  { attempts: 10, ms_in_between: 1000 },
  () => myprocess.spawn(["limactl", "shell", name, "sudo", "reboot"]),
)
await retryingPromise(
  { attempts: 60, ms_in_between: 1000 },
  () => myprocess.spawn(["limactl", "shell", name, "sudo", "systemctl", "--no-pager", "status", "gdm.service"]),
)

await myprocess.spawn(["limactl", "screenshot", name, "--output", path.join(out_dir, `${name}-${Date.now()}-extension-enabled.png`)])

await myprocess.spawn(["limactl", "shell", name, "sleep", "2s"])
await myprocess.spawn(["limactl", "shell", name, "sudo", "ydotool", "type", "the-password"])

await myprocess.spawn(["limactl", "shell", name, "sleep", "2s"])
await myprocess.spawn(["limactl", "shell", name, "sudo", "ydotool", "key", "28:1", "28:0"])

await myprocess.spawn(["limactl", "shell", name, "sleep", "10s"])
await myprocess.spawn(["limactl", "screenshot", name, "--output", path.join(out_dir, `${name}-${Date.now()}-logged-in.png`)])

