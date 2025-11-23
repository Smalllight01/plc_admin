import { NextResponse } from "next/server"
import { promises as fs } from "fs"
import path from "path"

const DATA_DIR = path.join(process.cwd(), ".data")
const FILE = path.join(DATA_DIR, "versions.json")

/**
 * GET：获取全部设计稿版本列表
 */
export async function GET() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true })
    const raw = await fs.readFile(FILE, "utf8").catch(() => "[]")
    const list = JSON.parse(raw)
    return NextResponse.json({ data: list })
  } catch (e) {
    return NextResponse.json({ error: "read_failed" }, { status: 500 })
  }
}

/**
 * POST：保存一个版本快照
 */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    await fs.mkdir(DATA_DIR, { recursive: true })
    const raw = await fs.readFile(FILE, "utf8").catch(() => "[]")
    const list = JSON.parse(raw)
    const item = {
      id: body.id ?? `v_${Date.now()}`,
      screenId: body.screenId,
      title: body.title ?? "未命名版本",
      desc: body.desc ?? "",
      author: body.author ?? "unknown",
      tags: body.tags ?? [],
      createdAt: Date.now(),
      snapshot: body.snapshot,
    }
    list.push(item)
    await fs.writeFile(FILE, JSON.stringify(list, null, 2), "utf8")
    return NextResponse.json({ data: item })
  } catch (e) {
    return NextResponse.json({ error: "write_failed" }, { status: 500 })
  }
}
