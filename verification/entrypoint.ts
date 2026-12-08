import * as fs from "node:fs"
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

await myprocess.spawn(
  ["limactl", "shell", name, "sudo", "tar", "-C", "/usr/share/gnome-shell/extensions", "-xzvf", "-"],
  () => fs.readFileSync("../.dist/autoselect-user-at-login@thaibert.com.tgz"),
)

await myprocess.spawn(
  [
    "limactl",
    "shell",
    name,
    "sudo", "tee", "/etc/dconf/db/gdm.d/99-the-plugin"
  ],
  () => [
    `[org/gnome/shell]`,
    `enabled-extensions=['autoselect-user-at-login@thaibert.com']`,
  ].map(line => line + "\n").join(""),
)

await myprocess.spawn(["limactl", "shell", name, "sudo", "dconf", "update"])
await myprocess.spawn(["limactl", "shell", name, "sudo", "reboot"])

const out_dir = ".temp"
fs.mkdirSync(out_dir, {recursive: true})
await myprocess.spawn(["limactl", "screenshot", name, "--output", path.join(out_dir, `${name}-${Date.now()}.png`)])

