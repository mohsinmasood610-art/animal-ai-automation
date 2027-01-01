export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({ status: "online" });
    }

    if (url.pathname === "/idea") {
      try {
        const result = await env.AI.run(
          "@cf/zai-org/glm-4.7-flash",
          {
            messages: [
              {
                role: "system",
                content: "Create one original, funny animal video idea. Include a title, animal, scene and punchline. Be concise."
              },
              {
                role: "user",
                content: "Create a funny animal video idea."
              }
            ],
            max_tokens: 300
          }
        );

        return Response.json({
 idea: result.choices?.[0]?.message?.content || result.choices?.[0]?.message?.reasoning || "No idea generated"
});
      } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
      }
    }

    return Response.json({ status: "running" });
  }
};
