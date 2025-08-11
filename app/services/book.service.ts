import * as repo from "@/app/repositories/book.repo";
import { CreateBookDTO, UpdateBookDTO } from "@/validation/book";
import { ObjectId } from "mongodb";

function toDTO(d: any) {
  return {
    _id: d._id.toString(),
    title: d.title,
    summary: d.summary ?? null,
    publishedYear: d.publishedYear ?? null,
    isbn: d.isbn ?? null,
    pages: d.pages ?? null,
    isAvailable: !!d.isAvailable,
    coverImage: d.coverImage ?? null,
    images: d.images ?? [],
    author: {
      _id: d.author._id.toString(),
      name: d.author.name,
    },
    genres: d.genres.map((g: any) => ({ _id: g._id.toString(), name: g.name })),
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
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

export async function create(data: CreateBookDTO) {
  if (!(await repo.authorExists(data.author))) throw new Error("AUTHOR_NOT_FOUND");
  if (!(await repo.genresExist(data.genres))) throw new Error("GENRES_NOT_FOUND");

  if (data.isbn) {
    const existing = await repo.findByISBN(data.isbn.trim());
    if (existing) throw new Error("ISBN_DUPLICATE");
  }

  const now = new Date();
  const doc = {
    title: data.title.trim(),
    summary: data.summary?.trim() ?? null,
    publishedYear: data.publishedYear ?? null,
    isbn: data.isbn?.trim() ?? null,
    pages: data.pages ?? null,
    author: new ObjectId(data.author),
    genres: data.genres.map(id => new ObjectId(id)),
    isAvailable: data.isAvailable ?? true,
    coverImage: data.coverImage ?? null,
    images: data.images ?? [],
    createdAt: now,
    updatedAt: now,
  };

  const res = await repo.insert(doc);
  const created = await repo.findById(res.insertedId.toString());
  return toDTO(created);
}

export async function update(id: string, data: UpdateBookDTO) {
  const set: any = { updatedAt: new Date() };

  if (typeof data.title === "string") set.title = data.title.trim();
  if (typeof data.summary !== "undefined") set.summary = data.summary?.trim() || null;
  if (typeof data.publishedYear !== "undefined") set.publishedYear = data.publishedYear ?? null;
  if (typeof data.pages !== "undefined") set.pages = data.pages ?? null;
  if (typeof data.isAvailable !== "undefined") set.isAvailable = data.isAvailable;
  if (typeof data.coverImage !== "undefined") set.coverImage = data.coverImage ?? null;
  if (Array.isArray(data.images)) set.images = data.images;

  if (typeof data.isbn === "string") {
    const isbn = data.isbn.trim();
    if (isbn.length > 0) {
      const existing = await repo.findByISBN(isbn, id);
      if (existing) throw new Error("ISBN_DUPLICATE");
      set.isbn = isbn;
    } else {
      set.isbn = null;
    }
  }

  if (typeof data.author === "string") {
    if (!(await repo.authorExists(data.author))) throw new Error("AUTHOR_NOT_FOUND");
    set.author = new ObjectId(data.author);
  }

  if (Array.isArray(data.genres)) {
    if (!(await repo.genresExist(data.genres))) throw new Error("GENRES_NOT_FOUND");
    set.genres = data.genres.map(g => new ObjectId(g));
  }

  const r = await repo.update(id, set);
  if (r.matchedCount === 0) throw new Error("NOT_FOUND");
}

export async function remove(id: string) {
  const r = await repo.remove(id);
  if (r.deletedCount === 0) throw new Error("NOT_FOUND");
}
