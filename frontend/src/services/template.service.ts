import api from "./api";

import type {
  PublishedTemplate
} from "../types/template.types";

export async function fetchTemplates() {
  const response =
    await api.get<PublishedTemplate[]>(
      "/templates"
    );

  return response.data;
}

export async function fetchTemplate(
  id: string
) {
  const response =
    await api.get<PublishedTemplate>(
      `/templates/${id}`
    );

  return response.data;
}

export async function publishTemplate(
  template: unknown
) {
  const response =
    await api.post<PublishedTemplate>(
      "/templates",
      template
    );

  return response.data;
}

export async function importTemplate(
  template: unknown
) {
  const response =
    await api.post<PublishedTemplate>(
      "/templates/import",
      template
    );

  return response.data;
}

export async function exportTemplate(
  id: string
) {
  const response = await api.get(
    `/templates/${id}/export`,
    {
      responseType: "blob"
    }
  );

  const url = URL.createObjectURL(
    response.data
  );

  const link =
    document.createElement("a");

  link.href = url;

  link.download = `template-${id}.json`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  );
}