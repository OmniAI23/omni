import Link from 'next/link';
import { Sparkles, Bot, Shield, Zap, MessageSquare, Globe, ArrowRight, Github, Twitter, Linkedin } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-100">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center gap-2.5 font-bold text-slate-900 text-xl">
              <div className="w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
                <Sparkles size={24} />
              </div>
              OmniService
            </div>
            <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
              <a href="#features" className="hover:text-blue-600 transition">Features</a>
              <a href="#solutions" className="hover:text-blue-600 transition">Solutions</a>
              <a href="#pricing" className="hover:text-blue-600 transition">Pricing</a>
              <Link href="/dashboard" className="px-5 py-2.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition shadow-lg shadow-blue-100">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-blue-600 text-sm font-bold mb-8 animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
            </span>
            Next-Gen AI Customer Support
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 mb-6">
            Intelligent Agents for <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Every Business Need.</span>
          </h1>
          <p className="max-w-2xl mx-auto text-xl text-slate-500 mb-10 leading-relaxed">
            Deploy sophisticated AI agents in minutes. Scale your customer service, sales, and support with multimodal intelligence that learns from your data.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/dashboard" className="w-full sm:w-auto px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold text-lg hover:bg-blue-700 transition shadow-2xl shadow-blue-200 flex items-center justify-center gap-2 group">
              Start Free Trial <ArrowRight className="group-hover:translate-x-1 transition" size={20} />
            </Link>
            <button className="w-full sm:w-auto px-8 py-4 bg-white text-slate-900 border border-slate-200 rounded-2xl font-bold text-lg hover:bg-slate-50 transition">
              Book a Demo
            </button>
          </div>
          
          <div className="mt-20 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent z-10 h-40 bottom-0" />
            <div className="rounded-3xl border border-slate-200 shadow-2xl overflow-hidden bg-slate-50 p-2 max-w-5xl mx-auto">
               <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden aspect-[16/9] flex items-center justify-center text-slate-400">
                  <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=2070" alt="Dashboard Preview" className="w-full h-full object-cover opacity-80" />
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need to scale</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">Powerful features designed to help you build, deploy, and manage AI agents at scale without writing a single line of code.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Zap className="text-blue-600" />,
                title: "Instant Deployment",
                desc: "Go from zero to a fully functional AI agent in less than 5 minutes. No coding required."
              },
              {
                icon: <MessageSquare className="text-indigo-600" />,
                title: "Multimodal Chat",
                desc: "Engage with users via text, audio, and images. Our agents understand context across all formats."
              },
              {
                icon: <Shield className="text-emerald-600" />,
                title: "Enterprise Security",
                desc: "Bank-grade encryption and privacy controls to ensure your business data stays secure."
              },
              {
                icon: <Globe className="text-sky-600" />,
                title: "Global Reach",
                desc: "Support customers in over 50+ languages with native-level fluency and cultural context."
              },
              {
                icon: <Bot className="text-purple-600" />,
                title: "Deep Learning",
                desc: "Agents continuously learn from interactions and documentation to provide more accurate answers."
              },
              {
                icon: <Sparkles className="text-amber-600" />,
                title: "Custom Branding",
                desc: "Fully customize the look and feel of your AI chat widget to match your brand identity."
              }
            ].map((feature, idx) => (
              <div key={idx} className="bg-white p-8 rounded-3xl border border-slate-200 hover:shadow-xl transition-all duration-300 group">
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-500 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-blue-600 rounded-[3rem] p-12 md:p-20 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 relative z-10">Ready to transform your <br /> customer experience?</h2>
            <p className="text-blue-100 text-lg mb-10 max-w-xl mx-auto relative z-10">Join 1,000+ companies using OmniService to automate their support and grow their business.</p>
            <div className="relative z-10">
                <Link href="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-600 rounded-2xl font-bold text-lg hover:bg-blue-50 transition shadow-xl">
                    Get Started Now <ArrowRight size={20} />
                </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2.5 font-bold text-slate-900 text-lg">
              <div className="w-8 h-8 bg-blue-600 text-white rounded-lg flex items-center justify-center">
                <Sparkles size={18} />
              </div>
              OmniService
            </div>
            <div className="flex gap-8 text-sm font-medium text-slate-500">
              <a href="#" className="hover:text-blue-600 transition">Privacy Policy</a>
              <a href="#" className="hover:text-blue-600 transition">Terms of Service</a>
              <a href="#" className="hover:text-blue-600 transition">Contact</a>
            </div>
            <div className="flex gap-4">
              <button className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition">
                <Twitter size={18} />
              </button>
              <button className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition">
                <Github size={18} />
              </button>
              <button className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition">
                <Linkedin size={18} />
              </button>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-50 text-center text-sm text-slate-400">
            © {new Date().getFullYear()} OmniService AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
