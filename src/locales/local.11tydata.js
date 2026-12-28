export default { eleventyComputed: { migas: (data) => [{ texto: data.local.h1.replace(/\*/g, ""), url: `/${data.local.slug}/` }] } };
