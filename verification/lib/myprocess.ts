import { Writable, Readable, Transform } from "node:stream"
import { pipeline } from "node:stream/promises"
import * as child_process from "node:child_process"

export const spawn =
  async (argv: Array<string>, input?: string | Buffer | DataView): Promise<{argv: Array<string>} & ({code: number} | {signal: string})> =>
    new Promise(async (resolve, reject) => {
      const p = child_process.spawn(argv[0], argv.slice(1))
      if (input) {
        p.stdin.write(input)
        p.stdin.end()
      }

      const write_to = (fd: Writable) => new Transform({
        transform(chunk, _encoding, callback) {
          fd.write(chunk)
          callback()
        }
      })

      const split_on_newlines = () => {
        let pending: Buffer | undefined
        return new Transform({
          transform(chunk, _encoding, callback) {
            if (pending) {
              this.push(pending)
              pending = undefined
            }

            let a, b = 0
            while (b < chunk.length) {
              if (chunk[b] === "\n".charCodeAt(0)) {
                this.push(chunk.subarray(a, b + 1))
                a = b + 1
              }
              b++
            }
            if (b == chunk.length) {
              pending = chunk.subarray(a, b)
            }
            callback()
          },
          flush(callback) {
            if (pending) {
              this.push(pending)
              pending = undefined
            }
            callback()
          }
        })
      }

      const prepend_timestamp = () => {
        return new Transform({
          transform(chunk, _encoding, callback) {
            this.push(`[${new Date().toISOString()}|${String(p.pid).padStart(7, " ")}] `)
            this.push(chunk)
            callback()
          }
        })
      }

      p.on("exit", (code: number | null, signal: number | null) => {
        if (signal !== null) {
          reject({ signal: signal, argv })
        }
        if (code === 0) {
          resolve({ code: code, argv })
        } else {
          reject({ code: code, argv })
        }
      })

      await Promise.all([
        pipeline(p.stdout, split_on_newlines(), prepend_timestamp(), write_to(process.stdout)),
        pipeline(p.stderr, split_on_newlines(), prepend_timestamp(), write_to(process.stderr)),
      ])
    })
