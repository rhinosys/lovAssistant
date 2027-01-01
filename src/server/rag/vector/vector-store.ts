import fs from "node:fs/promises";
import path from "node:path";
import { DocumentChunk, RAGSearchOptions, RAGSearchResult, VectorStore } from "../domain/types";
import { computeCosineSimilarity } from "./embeddings";
import { VectorStoreError } from "../domain/errors";
import { logger } from "../../observability/logger";

interface SerializedVectorIndex {
  version: string;
  createdAt: string;
  chunkCount: number;
  chunks: DocumentChunk[];
}

// Accents are often omitted when typing, and JavaScript's \w and \b only know ASCII letters.
const normalizeText = (text: string): string =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae");

export const tokenizeQuery = (queryText: string): string[] =>
  normalizeText(queryText)
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    // Keep short references such as "3D" or "A8".
    .filter((w) => w.length > 2 || (w.length === 2 && /\d/.test(w)));

export const computeKeywordScore = (queryWords: string[], content: string, title: string): number => {
  const text = normalizeText(`${title} ${content}`);
  let score = 0;
  for (const word of queryWords) {
    if (!word || word.length < 2) continue;
    const count = (text.match(new RegExp(`\\b${word}\\b`, "gi")) || []).length;
    if (count > 0) {
      score += 1 + Math.log(count);
    } else if (text.includes(word)) {
      score += 0.5;
    }
  }
  return score;
};

// Hybrid weighting shared by every local index.
export const hybridScore = (vectorScore: number, keywordScore: number): number =>
  vectorScore * 0.7 + Math.min(keywordScore / 4, 1) * 0.3;

export class LocalVectorStore implements VectorStore {
  private chunks: DocumentChunk[] = [];
  private indexPath: string;
  private loadedMtime = 0;
  private pendingChanges = false;

  constructor(indexPath?: string) {
    this.indexPath = indexPath || path.join(process.cwd(), "wiki-old", "vector-index.json");
  }

  getChunkCount(): number {
    return this.chunks.length;
  }

  async addChunks(chunks: DocumentChunk[]): Promise<void> {
    this.chunks.push(...chunks);
    this.pendingChanges = true;
  }

  async search(
    queryVector: number[] = [],
    queryText = "",
    options: RAGSearchOptions = {}
  ): Promise<RAGSearchResult[]> {
    const topK = options.topK ?? 5;
    const minScore = options.minScore ?? 0.05;
    const mode = options.mode ?? "hybrid";
    const namespaceFilter = options.namespace;

    // Refresh cached chunks when the CLI or web job publishes a new index.
    const mtime = await fs.stat(this.indexPath).then(stat => stat.mtimeMs).catch(() => 0);
    if (!this.pendingChanges && (this.chunks.length === 0 || mtime !== this.loadedMtime)) {
      await this.load();
    }

    if (this.chunks.length === 0) {
      return [];
    }

    const queryWords = tokenizeQuery(queryText);

    const scored: RAGSearchResult[] = [];

    for (const chunk of this.chunks) {
      if (namespaceFilter && !chunk.namespace.startsWith(namespaceFilter)) {
        continue;
      }

      let vectorScore = 0;
      if (queryVector.length > 0 && chunk.embedding && chunk.embedding.length > 0) {
        vectorScore = computeCosineSimilarity(queryVector, chunk.embedding);
      }

      let keywordScore = 0;
      if (queryWords.length > 0) {
        keywordScore = computeKeywordScore(queryWords, chunk.content, chunk.documentTitle);
      }

      let finalScore = 0;
      let matchType: RAGSearchResult["matchType"] = "hybrid";

      if (mode === "vector") {
        finalScore = vectorScore;
        matchType = "vector";
      } else if (mode === "keyword") {
        finalScore = keywordScore > 0 ? Math.min(keywordScore / 5, 1) : 0;
        matchType = "keyword";
      } else {
        // Hybrid mode (weighted)
        finalScore = hybridScore(vectorScore, keywordScore);
        matchType = vectorScore > 0 && keywordScore > 0 ? "hybrid" : vectorScore > 0 ? "vector" : "keyword";
      }

      if (finalScore >= minScore) {
        scored.push({
          chunk,
          score: finalScore,
          matchType,
        });
      }
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  async save(): Promise<void> {
    try {
      const dir = path.dirname(this.indexPath);
      await fs.mkdir(dir, { recursive: true });

      const payload: SerializedVectorIndex = {
        version: "1.0",
        createdAt: new Date().toISOString(),
        chunkCount: this.chunks.length,
        chunks: this.chunks,
      };

      const temporaryPath = `${this.indexPath}.${process.pid}.tmp`;
      await fs.writeFile(temporaryPath, JSON.stringify(payload), "utf-8");
      await fs.rename(temporaryPath, this.indexPath);
      this.loadedMtime = (await fs.stat(this.indexPath)).mtimeMs;
      this.pendingChanges = false;
      logger.info("Vector store index saved successfully", {
        path: this.indexPath,
        chunkCount: this.chunks.length,
      });
    } catch (err: unknown) {
      throw new VectorStoreError(`Failed to save vector store to ${this.indexPath}`, err);
    }
  }

  async load(): Promise<boolean> {
    try {
      const mtime = (await fs.stat(this.indexPath)).mtimeMs;
      const data = await fs.readFile(this.indexPath, "utf-8");
      const payload = JSON.parse(data) as SerializedVectorIndex;
      if (Array.isArray(payload.chunks)) {
        this.chunks = payload.chunks;
        this.loadedMtime = mtime;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
}
