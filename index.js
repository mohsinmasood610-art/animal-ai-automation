
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({ status: "online" });
    }

    if (url.pathname === "/idea") {
      try {
        const result = await env.AI.run(
          "@cf/google/gemma-4-26b-a4b-it",
          {
            messages: [
              {
                role: "system",
                content: "You are a creative animal video idea generator. Return exactly ONE finished idea. Do not show brainstorming, analysis, explanations, or alternatives. Use only these four fields: Title, Animal, Scene, Punchline."
              },
              {
                role: "user",
                content: "Create one original, funny, visually engaging animal video idea for a short-form video."
              }
            ],
            chat_template_kwargs: {
              enable_thinking: false,
            },
          }
        );

        const idea = result.choices?.[0]?.message?.content;

        return Response.json({
          idea: idea || "No idea generated"
        });

      } catch (error) {
        return Response.json(
          { error: error.message },
          { status: 500 }
        );
      }
    }

    return Response.json({ status: "running" });
  }
};
