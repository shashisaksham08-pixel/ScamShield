
const API = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:3001").replace(/\/+$/, "");

export async function callMCPTool(
  name: string,
  args: Record<string, unknown>
) {
  const response = await fetch(
    `${API}/api/tools/${encodeURIComponent(name)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error("MCP tool execution failed");
  }

  const output = JSON.parse(
    data.result.content[0].text
  );

  if (output.error) {
    throw new Error(output.error);
  }

    window.dispatchEvent(
    new CustomEvent("samarthan:assessment", {
      detail: { name, output }
    })
  );

  return output;
}
