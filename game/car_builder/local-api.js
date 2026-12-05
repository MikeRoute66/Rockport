import { modelId, normalizeSpec } from "./model_spec/normalize.js";
import { validateModel } from "./validation/validate.js";
import {
  deleteModel, getModel, listModels, readTemplates, saveDraft, saveModel, saveTemplate,
} from "../storage/models.js";
import { localRaceApi } from "../race/local-api.js";

const selectedDraftId = "rockport-active-draft";
const previewId = "rockport-dyno-" + crypto.randomUUID();

async function makeRecord(payload, id) {
  const validation = validateModel(payload);
  if (!validation.ok) throw new Error(validation.errors.join(" "));
  const spec = normalizeSpec(payload.spec);
  const baseId = String(payload.base_model_id || "").trim();
  const baseModelId = /^(?:engine_template_|shell_template_|import_engine_|import_shell_)/i.test(baseId)
    ? null : baseId || null;
  return {
    model_id: id ?? await modelId(spec),
    model_name: payload.model_name.trim(),
    spec,
    schema_version: spec.schema_version,
    base_model_id: baseModelId,
    model_photo_ref: payload.model_photo_ref || null,
    author_name: payload.author_name || "Local Player",
    version_created_at: new Date().toISOString(),
    validation_status: "valid",
  };
}

async function uniqueName(name, exceptId) {
  const normalized = String(name ?? "").trim().toLowerCase();
  return Boolean(normalized) && !(await listModels()).some(
    model => model.model_id !== exceptId && model.model_name.trim().toLowerCase() === normalized
  );
}

export async function listTemplates(kind) {
  return (await readTemplates()).filter(template => template.kind === kind).map(({ payload }) => ({
    template_id: payload.template_id,
    template_name: payload.template_name,
    inlinePayload: payload,
  }));
}

export async function localBuilderApi(path, method = "GET", data = {}) {
  if (method === "GET") return localRaceApi(path, {}, method);
  switch (path) {
    case "specs/validate":
      return validateModel(data);
    case "specs/check-model-name-unique":
      return { unique: await uniqueName(data.model_name, data.except_model_id) };
    case "specs/save-new-version": {
      if (!await uniqueName(data.model_name)) throw new Error("Model name must be unique.");
      const record = await makeRecord(data);
      await saveModel(record);
      return { ok: true, model_id: record.model_id };
    }
    case "specs/apply-to-session":
    case "specs/preview": {
      const preview = path === "specs/preview";
      const draft = await makeRecord(data, preview ? previewId : selectedDraftId);
      const saved = preview ? null : (await listModels()).find(
        model => model.model_name === draft.model_name
          && (JSON.stringify(model.spec) === JSON.stringify(draft.spec)
            || JSON.stringify(model.spec) === JSON.stringify(data.spec))
      );
      const record = saved || draft;
      if (!saved) await saveDraft(record);
      if (!preview) await localRaceApi("active-model", { model_id: record.model_id }, "POST");
      return { ok: true, model_id: record.model_id, preview };
    }
    case "specs/delete": {
      const model = await getModel(data.model_id);
      if (!model) throw new Error("Model not found.");
      await deleteModel(model.model_id);
      const active = await localRaceApi("active-model", {}, "GET");
      if (active.model_id === model.model_id) await localRaceApi("active-model", { model_id: "" }, "POST");
      return { ok: true };
    }
    case "templates/save-engine-template":
    case "templates/save-shell-template": {
      const kind = path.includes("engine") ? "engine" : "shell";
      if (!data.template_id || !data.template_name) throw new Error("Template name and ID are required.");
      await saveTemplate({ id: kind + ":" + data.template_id, kind, payload: data });
      return { ok: true, template_id: data.template_id };
    }
    case "specs/upload-model-photo":
      if (!/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(data.data_url || "")) throw new Error("Unsupported photo format.");
      return { ok: true, model_photo_ref: data.data_url };
    default:
      throw new Error("Unsupported builder operation.");
  }
}
