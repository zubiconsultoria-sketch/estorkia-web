export default { eleventyComputed: { migas: (data) => [{ texto: data.local.h1, url: `/${data.local.slug}/` }] } };
