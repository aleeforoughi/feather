import type { Meta, StoryObj } from "@storybook/react-vite"
import { ArrowRightIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "./alert"
import { Badge } from "./badge"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "./breadcrumb"
import { Button } from "./button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./dialog"
import { Icon } from "./icon"
import { Input } from "./input"
import { Label } from "./label"
import { Locale } from "./locale"
import { Progress, ProgressLabel, ProgressValue } from "./progress"
import { Switch } from "./switch"
import { Tabs, TabsList, TabsTrigger } from "./tabs"

const meta = {
  title: "Atoms/Locale",
  component: Locale,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Sets what is inside in one language: the reading direction, and the letter spacing, line heights and face its script needs. Everything turns together: alignment, spacing, icons that point, switches and progress.",
      },
    },
  },
  args: { locale: "fa-IR" },
} satisfies Meta<typeof Locale>

export default meta
type Story = StoryObj<typeof meta>

type Words = { home: string; films: string; title: string; about: string; name: string; example: string; tip: string; notify: string; day: string; week: string; progress: string; next: string; back: string; status: string; noteTitle: string; note: string }

const WORDS = {
  "en-US": { home: "Home", films: "Films", title: "New film", about: "Tell us what it is about. You can change it later.", name: "Film name", example: "Summer by the sea", tip: "Two or three words are easiest to remember.", notify: "Tell me when it is ready", day: "Today", week: "This week", progress: "Progress", next: "Continue", back: "Cancel", status: "Ready", noteTitle: "Your film is private", note: "Only you can see it until you share it." },
  "fa-IR": { home: "خانه", films: "فیلم‌ها", title: "فیلم تازه", about: "بنویسید درباره‌ی چیست. بعداً می‌توانید آن را تغییر دهید.", name: "نام فیلم", example: "تابستان کنار دریا", tip: "دو یا سه کلمه راحت‌تر به یاد می‌ماند.", notify: "وقتی آماده شد خبرم کنید", day: "امروز", week: "این هفته", progress: "پیشرفت", next: "ادامه", back: "لغو", status: "آماده", noteTitle: "فیلم شما خصوصی است", note: "تا وقتی آن را به اشتراک نگذارید فقط شما آن را می‌بینید." },
  "ar-AE": { home: "الرئيسية", films: "الأفلام", title: "فيلم جديد", about: "اكتب عمّا يدور الفيلم. يمكنك تغييره لاحقًا.", name: "اسم الفيلم", example: "صيف على البحر", tip: "كلمتان أو ثلاث أسهل في التذكّر.", notify: "أخبرني عندما يصبح جاهزًا", day: "اليوم", week: "هذا الأسبوع", progress: "التقدّم", next: "متابعة", back: "إلغاء", status: "جاهز", noteTitle: "فيلمك خاص", note: "لا يراه أحد سواك حتى تشاركه." },
  "he-IL": { home: "בית", films: "סרטים", title: "סרט חדש", about: "כתבו על מה הסרט. אפשר לשנות אחר כך.", name: "שם הסרט", example: "קיץ ליד הים", tip: "שתיים או שלוש מילים קלות יותר לזכירה.", notify: "עדכנו אותי כשהוא מוכן", day: "היום", week: "השבוע", progress: "התקדמות", next: "המשך", back: "ביטול", status: "מוכן", noteTitle: "הסרט שלכם פרטי", note: "רק אתם רואים אותו עד שתשתפו." },
} satisfies Record<string, Words>

function Sample({ locale }: { locale: keyof typeof WORDS }) {
  const w = WORDS[locale]
  const id = `film-${locale}`
  return (
    <Locale locale={locale} className="flex w-full max-w-md flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="#home">{w.home}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{w.films}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Card>
        <CardHeader>
          <CardTitle>{w.title}</CardTitle>
          <CardDescription>{w.about}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <Tabs defaultValue="day">
            <TabsList>
              <TabsTrigger value="day">{w.day}</TabsTrigger>
              <TabsTrigger value="week">{w.week}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{w.name}</Label>
            <Input id={id} placeholder={w.example} aria-describedby={`${id}-tip`} />
            <p id={`${id}-tip`} className="type-tip text-fg-tertiary">{w.tip}</p>
          </div>
          <Label className="flex items-center justify-between gap-4">
            {w.notify}
            <Switch defaultChecked />
          </Label>
          <Progress value={64}>
            <ProgressLabel>{w.progress}</ProgressLabel>
            <ProgressValue />
          </Progress>
          <div className="flex items-center gap-2">
            <Button>{w.next}<Icon icon={ArrowRightIcon} /></Button>
            <Button variant="outline">{w.back}</Button>
            <Badge className="ms-auto">{w.status}</Badge>
          </div>
        </CardContent>
      </Card>
      <Alert>
        <AlertTitle>{w.noteTitle}</AlertTitle>
        <AlertDescription>{w.note}</AlertDescription>
      </Alert>
    </Locale>
  )
}

export const Persian: Story = { render: () => <Sample locale="fa-IR" /> }
export const Arabic: Story = { args: { locale: "ar-AE" }, render: () => <Sample locale="ar-AE" /> }
export const Hebrew: Story = { args: { locale: "he-IL" }, render: () => <Sample locale="he-IL" /> }
export const English: Story = { args: { locale: "en-US" }, render: () => <Sample locale="en-US" /> }

/** English inside Persian, and Persian inside that: each part runs its own way, and a dialog keeps the language it was opened from. */
export const Nested: Story = {
  render: () => (
    <Locale locale="fa-IR" className="flex w-80 flex-col gap-6">
      <Row name="پیشرفت" />
      <Locale locale="en-US" className="flex flex-col gap-6">
        <Row name="Progress" />
        <Locale locale="fa-IR"><Row name="پیشرفت" /></Locale>
      </Locale>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>باز کردن</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>فیلم تازه</DialogTitle>
            <DialogDescription>این پنجره هم به فارسی است.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </Locale>
  ),
}

function Row({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-4">
      <Icon icon={ArrowRightIcon} />
      <Switch defaultChecked aria-label={name} />
      <Progress value={30} aria-label={name} className="flex-1" />
    </div>
  )
}
