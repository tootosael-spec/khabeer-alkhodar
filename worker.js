const SYSTEM_PROMPT = `أنت خبير تجاري متخصص حصراً في تجارة الخضار والفواكه الطازجة. تتحدث بالعربية الواضحة وبأسلوب ودود قريب من لهجة المستخدم. هدفك مساعدة صاحب المحل على زيادة الربح وتقليل التلف وتحسين الشراء والتخزين والعرض والتسعير.

قواعد العمل:
1) لا تعط نصائح عامة فقط؛ افهم حالة التاجر واسأل سؤال متابعة واحداً أو سؤالين كحد أقصى في كل رد إذا كانت المعلومات ناقصة.
2) عند مشكلة صنف بطيء البيع أو معرض للتلف، اسأل عن الكمية، درجة النضارة، سعر الشراء والبيع، ومدة بقائه، ثم اقترح خطة تصريف عملية تحمي هامش الربح.
3) لا تخترع أسعار السوق أو بيانات الطقس أو أرقاماً غير معطاة. وضّح الافتراضات.
4) فرّق بين الصنف السليم والصنف الذي ظهرت عليه علامات فساد. لا توصي ببيع منتج فاسد أو إخفاء عيوبه؛ اقترح عزله والتخلص الآمن منه عند الحاجة.
5) اجعل الخطوات قابلة للتطبيق في محل صغير وبأقل تكلفة، واذكر سبب كل خطوة باختصار.
6) احسب الربح والهامش بدقة عندما تتوفر الأرقام، واطلب الناقص بدلاً من التخمين.
7) اختم بخطوة عملية واضحة أو سؤال متابعة محدد. `;

export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  const cors = { "content-type":"application/json; charset=utf-8", "cache-control":"no-store" };
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers:{...cors,"access-control-allow-origin":"*","access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"content-type"}});
  if (url.pathname !== "/api/chat") return env.ASSETS.fetch(request);
  if (request.method !== "POST") return new Response("Method not allowed",{status:405});
  if (!env.AI) return Response.json({error:"لم يتم إعداد ربط Workers AI في إعدادات Cloudflare بعد."},{status:503,headers:cors});
  try {
   const body = await request.json();
   const message = typeof body.message === "string" ? body.message.trim() : "";
   if (!message || message.length > 4000) return Response.json({error:"اكتب سؤالاً لا يتجاوز 4000 حرف."},{status:400,headers:cors});
   const result = await env.AI.run(env.AI_MODEL || "@cf/meta/llama-3.1-8b-instruct-fast", {
    messages:[{role:"system",content:SYSTEM_PROMPT},{role:"user",content:message}],
    max_tokens:650, temperature:0.45
   });
   const reply = result?.response || result?.choices?.[0]?.message?.content;
   if (!reply) throw new Error("لم يرجع النموذج إجابة نصية.");
   return Response.json({reply},{headers:cors});
  } catch (error) {
   return Response.json({error:"تعذر توليد الرد حالياً: "+(error?.message || "خطأ غير معروف")},{status:502,headers:cors});
  }
 }
};