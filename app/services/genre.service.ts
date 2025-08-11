import * as repo from "@/app/repositories/genre.repo";
import { CreateGenreDTO, UpdateGenreDTO } from "@/validation/genre";

function toDTO(d: any) {
  return {
    _id: d._id.toString(),
    name: d.name,
    description: d.description ?? null,
  };
}

export async function list() {
  const docs = await repo.findAll();
  return docs.map(toDTO);
}

export async function get(id: string) {
  const doc = await repo.findById(id);
  if (!doc) throw new Error("NOT_FOUND");
  return toDTO(doc);
}

export async function create(data: CreateGenreDTO) {
  const name = data.name.trim();
  if (await repo.findByNameCI(name)) throw new Error("DUPLICATE");

  const now = new Date();
  const doc = {
    name,
    description: data.description?.trim() ?? null,
    createdAt: now,
    updatedAt: now,
  };
  const res = await repo.insert(doc);
  return { _id: res.insertedId.toString(), ...doc };
}

export async function update(id: string, data: UpdateGenreDTO) {
  const set: any = { updatedAt: new Date() };

  if (typeof data.name === "string") {
    const name = data.name.trim();
    if (!name) throw new Error("INVALID");
    if (await repo.findByNameCI(name, id)) throw new Error("DUPLICATE");
    set.name = name;
  }
  if (typeof data.description !== "undefined") {
    set.description = data.description?.trim() || null;
  }

  const r = await repo.update(id, set);
  if (r.matchedCount === 0) throw new Error("NOT_FOUND");
}

export async function remove(id: string) {
  const r = await repo.remove(id);
  if (r.deletedCount === 0) throw new Error("NOT_FOUND");
}
