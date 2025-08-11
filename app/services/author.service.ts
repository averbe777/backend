import * as repo from "@/app/repositories/author.repo";
import { CreateAuthorDTO, UpdateAuthorDTO } from "@/validation/author";

function toDTO(d: any) {
  return {
    _id: d._id.toString(),
    name: d.name,
    bio: d.bio ?? null,
    dateOfBirth: d.dateOfBirth ?? null,
    website: d.website ?? null,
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

export async function create(data: CreateAuthorDTO) {
  const name = data.name.trim();
  if (await repo.findByNameCI(name)) throw new Error("DUPLICATE");

  const now = new Date();
  const doc = {
    name,
    bio: data.bio?.trim() ?? null,
    dateOfBirth: data.dateOfBirth ?? null,
    website: data.website ?? null,
    createdAt: now,
    updatedAt: now,
  };

  const res = await repo.insert(doc);
  return { _id: res.insertedId.toString(), ...doc };
}

export async function update(id: string, data: UpdateAuthorDTO) {
  const set: any = { updatedAt: new Date() };

  if (typeof data.name === "string") {
    const name = data.name.trim();
    if (!name) throw new Error("INVALID");
    if (await repo.findByNameCI(name, id)) throw new Error("DUPLICATE");
    set.name = name;
  }
  if (typeof data.bio !== "undefined") set.bio = data.bio?.trim() || null;
  if (typeof data.dateOfBirth !== "undefined") set.dateOfBirth = data.dateOfBirth ?? null;
  if (typeof data.website !== "undefined") set.website = data.website ?? null;

  const r = await repo.update(id, set);
  if (r.matchedCount === 0) throw new Error("NOT_FOUND");
}

export async function remove(id: string) {
  const r = await repo.remove(id);
  if (r.deletedCount === 0) throw new Error("NOT_FOUND");
}
