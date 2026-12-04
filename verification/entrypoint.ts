import * as child_process from "node:child_process"
import * as fs from "node:fs"
import * as path from "node:path"

{
  const p = child_process.spawnSync("limactl", ["list"])
  console.log(String(p.stdout))
  console.log(String(p.stderr))
}

const name = "fedora"
if (true) {
  {
    const p = child_process.spawnSync("limactl", ["delete", name, "--force"])
    console.log(String(p.stdout))
    console.log(String(p.stderr))
  }
  
  {
    const p = child_process.spawnSync("limactl", ["start", "--name", name, "--tty=false", "fedora-44.yaml"])
    console.log(String(p.stdout))
    console.log(String(p.stderr))
  }
}

{
  const tar_file = fs.readFileSync("../.dist/autoselect-user-at-login@thaibert.com.tgz")
  console.log("tar file:", tar_file.length, "bytes")
  const p = child_process.spawnSync(
    "limactl",
    [
      "shell",
      name,
      "sudo", "tar",
      "-C", "/usr/share/gnome-shell/extensions",
      "-xzvf", "-",
    ],
    {
      input: tar_file,
    },  
  )
  console.log(String(p.stdout))
  console.log(String(p.stderr))
}

{
  const p = child_process.spawnSync(
    "limactl",
    [
      "shell",
      name,
      "sudo", "tee", "/etc/dconf/db/gdm.d/99-the-plugin"
    ],
    {
      input: [
        `[org/gnome/shell]`,
        `enabled-extensions=['autoselect-user-at-login@thaibert.com']`,
      ].map(line => line + "\n").join("")
    },
  )
  console.log(String(p.stdout))
  console.log(String(p.stderr))
}

{
  const p = child_process.spawnSync(
    "limactl",
    [
      "shell",
      name,
      "sudo", "dconf", "update",
    ]
  )
  console.log(String(p.stdout))
  console.log(String(p.stderr))
}

{
  const p = child_process.spawnSync(
    "limactl",
    [
      "shell",
      name,
      "sudo", "reboot", "now",
    ]
  )
  console.log(String(p.stdout))
  console.log(String(p.stderr))
}

const out_dir = ".temp"
fs.mkdirSync(out_dir, {recursive: true})
{
  const p = child_process.spawnSync(
    "limactl",
    [
      "screenshot",
      name,
      "--output", path.join(out_dir, `${name}-${Date.now()}.png`)
    ],
  )
}

