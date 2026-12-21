import { PublicHeader } from "@/components/public-header";
import { getI18n } from "@/i18n/server";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { lang, dict } = await getI18n();

  return (
    <>
      <PublicHeader lang={lang} dict={dict} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-6 pb-16 sm:pt-12">{children}</main>
    </>
  );
}
