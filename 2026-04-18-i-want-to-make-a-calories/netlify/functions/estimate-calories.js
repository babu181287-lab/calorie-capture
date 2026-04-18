const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024;

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return jsonResponse(204, {});
  }

  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Method not allowed." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return jsonResponse(500, {
      error: "OPENAI_API_KEY is missing on the server.",
    });
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const photoDataUrl = String(body.photoDataUrl || "").trim();

    if (!title && !description && !photoDataUrl) {
      return jsonResponse(400, {
        error: "Provide a title, description, photo, or a combination of them.",
      });
    }

    if (photoDataUrl && approximateDataUrlBytes(photoDataUrl) > MAX_IMAGE_SIZE_BYTES) {
      return jsonResponse(400, {
        error: "Image is too large. Please use a smaller photo.",
      });
    }

    const requestBody = {
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text:
                "You estimate meal calories for a consumer nutrition app. Be practical and cautious. Use the image and text together when both are present. Return a realistic single-meal estimate and brief user-friendly explanation.",
            },
          ],
        },
        {
          role: "user",
          content: buildUserContent({ title, description, photoDataUrl }),
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "calorie_estimate",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              mealName: {
                type: "string",
              },
              estimatedCalories: {
                type: "integer",
              },
              confidence: {
                type: "string",
                enum: ["low", "medium", "high"],
              },
              summary: {
                type: "string",
              },
              reasoning: {
                type: "string",
              },
            },
            required: [
              "mealName",
              "estimatedCalories",
              "confidence",
              "summary",
              "reasoning",
            ],
          },
        },
      },
      max_output_tokens: 300,
    };

    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    });

    const raw = await response.json();
    if (!response.ok) {
      return jsonResponse(response.status, {
        error: raw.error?.message || "OpenAI request failed.",
      });
    }

    const content = extractOutputText(raw);
    if (!content) {
      return jsonResponse(502, {
        error: "No estimate content was returned by the AI service.",
      });
    }

    const parsed = JSON.parse(content);
    return jsonResponse(200, parsed);
  } catch (error) {
    return jsonResponse(500, {
      error: error.message || "Unexpected server error.",
    });
  }
};

function buildUserContent({ title, description, photoDataUrl }) {
  const sections = [
    {
      type: "input_text",
      text: [
        "Estimate calories for this meal.",
        title ? `Meal title: ${title}` : "Meal title: not provided",
        description ? `Meal description: ${description}` : "Meal description: not provided",
        "Reply using the provided JSON schema only.",
      ].join("\n"),
    },
  ];

  if (photoDataUrl) {
    sections.push({
      type: "input_image",
      image_url: photoDataUrl,
      detail: "low",
    });
  }

  return sections;
}

function approximateDataUrlBytes(dataUrl) {
  const parts = dataUrl.split(",");
  const base64 = parts[1] || "";
  return Math.ceil((base64.length * 3) / 4);
}

function extractOutputText(responseBody) {
  if (responseBody.output_text) {
    return responseBody.output_text;
  }

  const outputItems = Array.isArray(responseBody.output) ? responseBody.output : [];
  for (const item of outputItems) {
    const contentItems = Array.isArray(item.content) ? item.content : [];
    for (const content of contentItems) {
      if (typeof content.text === "string" && content.text.trim()) {
        return content.text;
      }
    }
  }

  return "";
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
    body: JSON.stringify(body),
  };
}
