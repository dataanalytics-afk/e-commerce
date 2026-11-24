import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer id="contact" className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="relative w-32 h-10 mb-4">
              <Image
                src="https://oltimo.co.in/wp-content/uploads/2026/02/Oltimo-Logo_page-0001.jpg"
                alt="Oltimo Logo"
                fill
                className="object-contain object-left brightness-0 invert"
              />
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              Premium Industrial & Automotive Lubricants engineered for superior
              performance and longer equipment life.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-amber-400 transition">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-amber-400 transition">
                  Products
                </Link>
              </li>
              <li><Link href="/lubricants" className="hover:text-amber-400 transition">Lubricants</Link></li>
              <li><Link href="/batteries" className="hover:text-amber-400 transition">Batteries</Link></li>
              <li><Link href="/tyres" className="hover:text-amber-400 transition">Tyres</Link></li>
              <li>
                <Link href="/about" className="hover:text-amber-400 transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-amber-400 transition">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/finder" className="hover:text-amber-400 transition">
                  Product finder
                </Link>
              </li>
              <li>
                <Link href="/learn/viscosity" className="hover:text-amber-400 transition">
                  Oil grades explained
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-amber-400 transition">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-amber-400 transition">
                  Cart
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-amber-400 transition">
                  Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Corporate Office</h4>
            <p className="text-sm text-gray-400 leading-relaxed">
              SCO – 37, Sec 12A, Ground Floor,
              <br />
              HUDA Market, Old Delhi Gurgaon Road,
              <br />
              Gurgaon – 122001, Haryana
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Plant / Factory</h4>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              39th Milestone, NH8, Gurugram,
              <br />
              Opp. Bestech Cyber Park,
              <br />
              Narsinghpur – 122004, Haryana
            </p>
            <p className="text-sm">
              <span className="text-white font-medium">Phone:</span>{" "}
              <a href="tel:+919717139396" className="hover:text-amber-400">
                +91 97171 39396
              </a>
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <p>© 2026 Oltimo Lubes & Chemicals Pvt. Ltd. All rights reserved.</p>
          <Link href="/contact" className="hover:text-gray-300 transition">Contact Oltimo</Link>
        </div>
      </div>
    </footer>
  );
}
