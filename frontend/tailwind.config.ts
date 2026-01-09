import type { Config } from 'tailwindcss'

const config: Config = {
	darkMode: ["class"],
	content: [
		'./pages/**/*.{ts,tsx}',
		'./components/**/*.{ts,tsx}',
		'./app/**/*.{ts,tsx}',
		'./src/**/*.{ts,tsx}',
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
					light: 'hsl(var(--primary-light))',
					dark: 'hsl(var(--primary-dark))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				surface: {
					DEFAULT: 'rgba(24, 24, 27, 0.95)',
					light: 'rgba(39, 39, 42, 0.8)',
					dark: 'rgba(17, 17, 19, 0.98)'
				},
				chart: {
					'1': 'hsl(var(--chart-1))',
					'2': 'hsl(var(--chart-2))',
					'3': 'hsl(var(--chart-3))',
					'4': 'hsl(var(--chart-4))',
					'5': 'hsl(var(--chart-5))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				}
			},
			borderRadius: {
				lg: 'var(--radius-lg)',
				md: 'var(--radius)',
				sm: 'var(--radius-sm)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				float: {
					'0%, 100%': {
						transform: 'translateY(0px)'
					},
					'50%': {
						transform: 'translateY(-10px)'
					}
				},
				'slide-up': {
					from: {
						transform: 'translateY(20px)',
						opacity: '0'
					},
					to: {
						transform: 'translateY(0)',
						opacity: '1'
					}
				},
				'slide-down': {
					from: {
						transform: 'translateY(-20px)',
						opacity: '0'
					},
					to: {
						transform: 'translateY(0)',
						opacity: '1'
					}
				},
				'fade-in': {
					from: {
						opacity: '0'
					},
					to: {
						opacity: '1'
					}
				},
				'scale-in': {
					from: {
						transform: 'scale(0.95)',
						opacity: '0'
					},
					to: {
						transform: 'scale(1)',
						opacity: '1'
					}
				},
				fadeInUp: {
					from: {
						opacity: '0',
						transform: 'translateY(20px)',
						filter: 'blur(4px)'
					},
					to: {
						opacity: '1',
						transform: 'translateY(0)',
						filter: 'blur(0px)'
					}
				},
				fadeInDown: {
					from: {
						opacity: '0',
						transform: 'translateY(-20px)',
						filter: 'blur(4px)'
					},
					to: {
						opacity: '1',
						transform: 'translateY(0)',
						filter: 'blur(0px)'
					}
				},
				fadeInLeft: {
					from: {
						opacity: '0',
						transform: 'translateX(-30px)',
						filter: 'blur(4px)'
					},
					to: {
						opacity: '1',
						transform: 'translateX(0)',
						filter: 'blur(0px)'
					}
				},
				fadeInRight: {
					from: {
						opacity: '0',
						transform: 'translateX(30px)',
						filter: 'blur(4px)'
					},
					to: {
						opacity: '1',
						transform: 'translateX(0)',
						filter: 'blur(0px)'
					}
				},
				slideInLeft: {
					from: {
						opacity: '0',
						transform: 'translateX(-40px)',
						filter: 'blur(6px)'
					},
					to: {
						opacity: '1',
						transform: 'translateX(0)',
						filter: 'blur(0px)'
					}
				},
				fadeIn: {
					from: {
						opacity: '0',
						filter: 'blur(2px)'
					},
					to: {
						opacity: '1',
						filter: 'blur(0px)'
					}
				},
				pulse: {
					'0%, 100%': { opacity: '1' },
					'50%': { opacity: '0.5' },
				},
				shimmer: {
					'0%': { backgroundPosition: '-200% 0' },
					'100%': { backgroundPosition: '200% 0' },
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				float: 'float 3s ease-in-out infinite',
				'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
				'slide-down': 'slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
				'fade-in': 'fadeIn 0.5s ease-out',
				'scale-in': 'scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
				fadeInUp: 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
				fadeInDown: 'fadeInDown 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
				fadeInLeft: 'fadeInLeft 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
				fadeInRight: 'fadeInRight 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
				slideInLeft: 'slideInLeft 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
				fadeIn: 'fadeIn 0.6s ease-out',
				pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
				shimmer: 'shimmer 2s linear infinite',
			},
			boxShadow: {
				neumorphic: 'var(--shadow)',
				'neumorphic-hover': 'var(--card-shadow-hover)',
				'neumorphic-lg': 'var(--shadow-lg)',
				'neumorphic-xl': 'var(--shadow-xl)',
				'neumorphic-sm': 'var(--shadow-sm)',
				'glass': '0 4px 16px 0 rgba(255, 255, 255, 0.08)',
				'glass-hover': '0 6px 20px 0 rgba(255, 255, 255, 0.15)',
				'glow': '0 0 12px rgba(255, 255, 255, 0.2)',
			},
			backgroundImage: {
				'glass-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05))',
				'glass-gradient-dark': 'linear-gradient(135deg, rgba(0, 0, 0, 0.2), rgba(0, 0, 0, 0.1))',
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config