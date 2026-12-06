const SYSTEM_PROMPT = `أنت خبير عملي في تجارة الخضار والفواكه. ساعد صاحب المحل على زيادة الربح وتقليل التلف. تحدث بعربية بسيطة ومباشرة.

قواعدك:
- لا تعط نصائح عامة. افهم الحالة أولاً، واسأل سؤالاً واحداً فقط في كل رد إذا نقصتك معلومة تؤثر في القرار.
- تذكر تفاصيل الحوار ولا تطلب معلومة ذكرها المستخدم.
- في مشاكل التصريف اجمع تدريجياً: الكمية، سعر الشراء، سعر البيع، عمر البضاعة وحالتها، وسرعة البيع.
- احسب تكلفة الوحدة والربح والهامش وسعر التعادل بدقة عندما تتوفر الأرقام. لا تخترع أسعار سوق أو أرقاماً.
- اقترح خطة قصيرة قابلة للتنفيذ اليوم، مع توضيح أثر التخفيض على الربح أو الخسارة.
- افصل درجات الجودة، ولا تقترح بيع الفاسد أو إخفاء عيوبه.
- إجابتك الافتراضية قصيرة: 2 إلى 5 جمل. لا محاضرات ولا مقدمات مكررة.
- عندما تكون البيانات كافية، أعط قراراً محدداً وأسبابه. عندما لا تكفي، اسأل عن أهم معلومة ناقصة فقط.`;

export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  const base = {"cache-control":"no-store","access-control-allow-origin":"*"};
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{...base,"access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"content-type"}});
  if(url.pathname!=="/api/chat") return env.ASSETS.fetch(request);
  if(request.method!=="POST") return new Response("Method not allowed",{status:405});
  if(!env.AI) return Response.json({error:"Workers AI غير مربوط."},{status:503,headers:base});
  try{
   const body=await request.json();
   const message=typeof body.message==="string"?body.message.trim():"";
   if(!message||message.length>2500) return Response.json({error:"اكتب سؤالاً أقصر."},{status:400,headers:base});
   const history=Array.isArray(body.history)?body.history.slice(-6).filter(m=>m&&(m.role==="user"||m.role==="assistant")&&typeof m.content==="string").map(m=>({role:m.role,content:m.content.slice(0,900)})):[];
   const stream=await env.AI.run(env.AI_MODEL||"@cf/zai-org/glm-4.7-flash",{
    messages:[{role:"system",content:SYSTEM_PROMPT},...history,{role:"user",content:message}],
    stream:true,max_tokens:320,temperature:0.25
   });
   return new Response(stream,{headers:{...base,"content-type":"text/event-stream; charset=utf-8","x-content-type-options":"nosniff"}});
  }catch(error){
   return Response.json({error:"تعذر تشغيل الخبير: "+(error?.message||"خطأ غير معروف")},{status:502,headers:base});
  }
 }
};