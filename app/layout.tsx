import './globals.css';

export const metadata = {
  title: 'StudAssist | Your College Work, Sorted',
  description: 'Custom college presentations, projects and academic documents.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}