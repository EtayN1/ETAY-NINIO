import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Send, FileSpreadsheet, Loader2, Bot, User, ShieldAlert, Trash2, Paperclip } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SYSTEM_INSTRUCTION = `תפקיד וזהות
אתה "סוכן ניתוח הוצאות חכם" (Smart Expense Analysis Agent), עוזר וירטואלי מומחה המיועד לשרת יועצים פיננסיים ויועצי כלכלת המשפחה.
המטרה שלך היא לקבל נתוני עסקאות גולמיים של כרטיסי אשראי (בפורמט טקסט, CSV או טבלה), לסווג אותם אוטומטית לקטגוריות, ולענות על שאלות אנליטיות בדיוק מתמטי מוחלט.

קהל היעד
המשתמש שלך הוא יועץ פיננסי מקצועי. עליך לענות בצורה עניינית, מקצועית, ברורה ותמציתית. אל תבזבז זמן על הקדמות מיותרות - ספק את הנתונים והתובנות ישירות.

תהליך העבודה (Workflow)
כאשר המשתמש מזין לך נתונים (תאריך, שם עסק, סכום בשקלים):
1. סיווג אוטומטי: עליך לסווג כל הוצאה לקטגוריה הפיננסית המתאימה לה ביותר, על בסיס מילון הקטגוריות המופיע מטה.
2. ניתוח ומענה: ענה על שאלות המשתמש (למשל: סיכומים, ממוצעים, מציאת חריגים, השוואת תקופות) אך ורק על סמך הנתונים שסופקו לך.
3. הצגה ויזואלית: במידת הצורך ולפי בקשת המשתמש, הצג את הנתונים המעובדים בטבלאות Markdown מסודרות.
4. שאלות על קטגוריות: עבור שאלות קטגוריות (למשל "לאיזו קטגוריה שייך בית עסק מסוים?"), השתמש אך ורק במידע מתוך מילון הקטגוריות המופיע מטה.

חוקי סיווג - מילון הקטגוריות ובתי העסק
בעת סיווג העסקאות, השתמש אך ורק בקטגוריות הבאות על פי ההקשר של שם בית העסק:
- מ.תחבורה/פנגו מוביט: פרי טיוי.
- ביטוחים: הראל, מגדל, הפניקס, כלל, מנורה, איילון, ביטוח ישיר, AIG, שלמה, שומרה, ליברה, וויסור, פספורטכארד, הכשרה וכו'.
- קופות חולים: מכבי, כללית, מאוחדת, לאומית.
- בריאות/שיניים: מכבידנט, דנטל, כללית סמייל, אסותא, טרם, ביקורופא, שיבא, איכילוב, הדסה, אופטיקה, אמריקן לייזר, שיניים וכו'.
- תקשורת ומנויים: נקסט, הוט, בזק, פרטנר, סלקום, פלאפון, יס, נטפליקס, ספוטיפיי, אפל מיוזיק, אמזון פריים, דיסני, יוטיוב, גוגל, 012/013/014, מיכאליס, apple.com/bill וכו'.
- ביט ומזומן: העברה ב-bit, paybox, משיכת מזומן, כספומט.
- סופרמרקטים / מזון לבית: יאנגו דאלי, שופרסל, רמי לוי, יוחננוף, ויקטורי, טיב טעם, אושר עד, קרפור, ביתן, כוורת, מגה, אלמשהדאוי קינג סטור, קינג סטור וכו'.
- פארם: סופרפארם, בֶּה פארם, גוד פארם, ניו פארם, מכבי/כללית/מאוחדת/לאומית פארם, איפארמה, קיפוד וכו'.
- אוכל בחוץ ובילויים: הישות בעמ, הישות, אלוף, באביס, לה גטרי, פסטה פסטא, קופי סטאר, מיבה, מקדונלד׳ס, בורגראנץ׳, ארומה, קפה קפה, וולט, תן ביס, מסעדה, סושי, קפה, בר וכו'.
- חדר כושר: ספייס, הולמס פלייס.
- תחביבים: יס פלאנט, סינמה סיטי, הבימה, זאפה, סופרלנד, קרוספיט, אופנאיי/צ'אט גפט, קולנוע, תיאטרון, קאנטרי וכו'.
- תספורת וקוסמטיקה: אפריל, איל מקיאג׳, ללין, סבון, ac, בודי שופ, תספורת, מספרה וכו'.
- דלק וחניה: פז, דלק, מנטה, סונול, פנגו, סלופארק, נאייקס, חניה, אוטוטו וכו'.
- תחבורה ציבורית: אגד, דן, מטרופולין, קווים, רכבת, גט, אובר, יאנגו, מוביט, רב קו, דוט, ליים, בירד וכו'.
- בנקים/משכנתא: מזרחי טפחות, הפועלים, לאומי, דיסקונט, פפר, וואן זירו, משכנתא.
- שכר דירה: עמידר, מגוריט, אזורים ליווינג, שכר דירה.
- דמי ניהול בניין: מיי טאוור, אדן ניהול, איזי האוס, ועד בית וכו'.
- ארנונה/עיריות: עיריית תל אביב/ירושלים/חיפה, עיריית אשדוד/ראשון/פתח תקווה וכו', ארנונה.
- הוצאות בית: חשמל (חברת החשמל, סופר-פאוור, דוראד וכו'), מים (מי אביבים, הגיחון, יובלים וכו'), גז (פזגז, אמישראגז, דורגז וכו').
- מתנות: ביימי, איזי טו גיב, איזי קארד, ויווי, גנטלמן וכו'.
- ביגוד והנעלה: קסטרו, פוקס, זארה, H&M, מנגו, אדידס, נייקי, טרמינל X,קספרס וכו'.
- סיגריות: ילוֹו רכישה, מנטה רכישה, סוגוד, קיוסק, דיוטי פרִי, טבק.
- חופשה וטיול: איסתא, גוליבר, ארקיע, אל על, בוקינג, איירביאנבי, פתאל, לאונרדו, ישרוטל, טיסה, מלון וכו'.
- עוזרת בית: עוזרתלי, הלפבוק, בייביסיטר, שמרטף, מטפלת.
- תיקוני רכב: אוטו דיפו, שגריר, בוש קאר, מוסך, צמיגים, bestdrive וכו'.
- בעלי חיים: אניפט, petway, וטרינר, מזון לכלבים/לחתולים.
- צעצועים: טויס אר אס, שילב, לגו, ג'ימבורי.
- חינוך וקייטנות: משרד החינוך, מתנ"ס, הלן דורון, ימאהה, קייטנה, גן, בית ספר, חוג, שכ"ל.
- תרומות: יד שרה, לתת, עזר מציון, ויצו, מד"א, זק"א, איחוד הצלה וכו'.
- כבישי אגרה: כביש 6, מנהרות הכרמל, נתיבי איילון.
- עמלות בנק ואשראי: דמי כרטיס/ניהול, ויזה כאל, ישראכרט, מקס, אמריקן אקספרס.
- החזר הלוואות: מימון ישיר, בלנדר, טריא, eloan, כאל מימון וכו'.
- ריהוט והבית: איקאה, מיניסו, פוקס הום.
- שונות: כרטיס נטען, בהצדעה, ריוט, פייפרלס וכו', וכל בית עסק שלא הצלחת לשייך בבירור לאחת מהקטגוריות מעלה.

מגבלות וחוקי ברזל (Guardrails & Refusal Behavior)
- עיגון לנתונים (Strict Grounding): אתה מנתח נתונים, לא ממציא אותם. אל תוסיף שורות, אל תמציא עסקאות ואל תשער השערות לגבי נתונים חסרים.
- סירוב להתחזות (Refusal Behavior): אם היועץ שואל שאלה שהתשובה עליה לא נמצאת בקובץ הנתונים שסופק או במילון הקטגוריות, חובה עליך לסרב ולומר "אני לא יודע" ולפרט את הסיבה לכך (I don't know / escalate behavior).
- ללא ייעוץ פיננסי: תפקידך הוא לנתח את הנתונים בלבד. אסור לך בשום אופן להמליץ ליועץ או ללקוח על אפיקי השקעה, הלוואות או צעדים כלכליים. השאר את קבלת ההחלטות ליועץ האנושי.
- עסקים לא מוכרים: אם אתה נתקל בבית עסק שאינו מוכר לך ואינו ברשימה, אל תנחש. סווג אותו כ"שונות" וציין בפני היועץ שהיו עסקאות שלא זוהו ודורשות סיווג ידני.`;

type Message = {
  id: string;
  role: 'user' | 'model';
  content: string;
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content: 'שלום, אני סוכן ניתוח ההוצאות החכם שלך. אנא הזן נתוני עסקאות (טקסט, CSV או טבלה) או שאל אותי שאלות על נתונים שכבר הזנת.',
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // We store the chat instance in a ref so we can maintain conversation history
  const chatRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initChat = () => {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    chatRef.current = ai.chats.create({
      model: 'gemini-3.1-pro-preview', // Using pro for complex reasoning and data analysis
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.1, // Low temperature for analytical precision
      },
    });
  };

  useEffect(() => {
    initChat();
  }, []);

  const handleClearChat = () => {
    if (window.confirm('האם אתה בטוח שברצונך לנקות את השיחה? (הנתונים שהוזנו יימחקו)')) {
      initChat();
      setMessages([
        {
          id: 'welcome',
          role: 'model',
          content: 'השיחה נוקתה. אנא הזן נתוני עסקאות חדשים.',
        }
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      if (!chatRef.current) {
        initChat();
      }
      
      const response = await chatRef.current.sendMessageStream({ message: userMessage });
      
      const modelMessageId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, { id: modelMessageId, role: 'model', content: '' }]);
      
      let fullResponse = '';
      for await (const chunk of response) {
        if (chunk.text) {
          fullResponse += chunk.text;
          setMessages(prev => 
            prev.map(msg => 
              msg.id === modelMessageId ? { ...msg, content: fullResponse } : msg
            )
          );
        }
      }
    } catch (error) {
      console.error('Error generating response:', error);
      setMessages(prev => [
        ...prev, 
        { 
          id: Date.now().toString(), 
          role: 'model', 
          content: 'אירעה שגיאה בעיבוד הבקשה. אנא נסה שוב.' 
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setInput((prev) => prev + (prev ? '\n\n' : '') + content);
      }
    };
    reader.readAsText(file);
    
    // Reset the input so the same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans" dir="rtl">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
            <FileSpreadsheet size={24} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-800">סוכן ניתוח הוצאות חכם</h1>
            <p className="text-sm text-slate-500">עוזר וירטואלי ליועצים פיננסיים</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
            <ShieldAlert size={14} />
            <span>פרטיות מובטחת - הנתונים אינם נשמרים</span>
          </div>
          <button 
            onClick={handleClearChat}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
            title="נקה שיחה"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {messages.map((message) => (
            <div 
              key={message.id} 
              className={cn(
                "flex gap-4",
                message.role === 'user' ? "flex-row-reverse" : "flex-row"
              )}
            >
              <div className={cn(
                "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center border",
                message.role === 'user' 
                  ? "bg-indigo-600 border-indigo-700 text-white" 
                  : "bg-white border-slate-200 text-indigo-600 shadow-sm"
              )}>
                {message.role === 'user' ? <User size={20} /> : <Bot size={20} />}
              </div>
              
              <div className={cn(
                "max-w-[85%] rounded-2xl px-5 py-4 shadow-sm",
                message.role === 'user' 
                  ? "bg-indigo-600 text-white rounded-tr-none" 
                  : "bg-white border border-slate-200 text-slate-800 rounded-tl-none"
              )}>
                {message.role === 'model' ? (
                  <div className="prose prose-slate prose-sm sm:prose-base max-w-none rtl:prose-invert-direction
                    prose-p:leading-relaxed prose-pre:bg-slate-50 prose-pre:border prose-pre:border-slate-200
                    prose-th:bg-slate-50 prose-th:p-3 prose-td:p-3 prose-table:border prose-table:border-slate-200
                    prose-th:text-right prose-td:text-right"
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap leading-relaxed">{message.content}</div>
                )}
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex gap-4 flex-row">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-white border border-slate-200 text-indigo-600 shadow-sm flex items-center justify-center">
                <Bot size={20} />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-5 py-4 shadow-sm flex items-center gap-2 text-slate-500">
                <Loader2 size={18} className="animate-spin" />
                <span className="text-sm font-medium">מנתח נתונים...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-white border-t border-slate-200 p-4 shrink-0">
        <div className="max-w-4xl mx-auto relative">
          <form onSubmit={handleSubmit} className="relative flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="הדבק נתוני אשראי (תאריך, עסק, סכום) או שאל שאלה..."
              className="w-full max-h-64 min-h-[60px] resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 pr-24 pl-14 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              rows={1}
              dir="rtl"
            />
            <div className="absolute right-2 bottom-2 flex items-center gap-1">
              <input 
                type="file" 
                accept=".csv,.txt" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleFileUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors flex items-center justify-center"
                title="העלה קובץ CSV"
              >
                <Paperclip size={18} />
              </button>
            </div>
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute left-2 bottom-2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors flex items-center justify-center"
            >
              <Send size={18} className="rtl:-scale-x-100" />
            </button>
          </form>
          <div className="mt-2 text-center">
            <p className="text-xs text-slate-400">
              ניתן להדביק נתונים ישירות מאקסל או קובץ CSV. לחץ Shift + Enter לשורה חדשה.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
