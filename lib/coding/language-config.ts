/**
 * Language Configuration
 * Defines templates and settings for each supported language
 */

export const LANGUAGE_CONFIG = {
  python: {
    name: 'Python',
    fileExtension: '.py',
    template: `# Write your solution here
def solve():
    # Read input and implement your solution
    pass

if __name__ == "__main__":
    solve()
`,
    syntax: 'python',
  },
  java: {
    name: 'Java',
    fileExtension: '.java',
    template: `public class Solution {
    public static void main(String[] args) {
        // Write your solution here
    }
}
`,
    syntax: 'java',
  },
  c: {
    name: 'C',
    fileExtension: '.c',
    template: `#include <stdio.h>

int main() {
    // Write your solution here
    return 0;
}
`,
    syntax: 'c',
  },
  cpp: {
    name: 'C++',
    fileExtension: '.cpp',
    template: `#include <iostream>
using namespace std;

int main() {
    // Write your solution here
    return 0;
}
`,
    syntax: 'cpp',
  },
};

export type ProgrammingLanguage = keyof typeof LANGUAGE_CONFIG;

export function getLanguageConfig(language: ProgrammingLanguage) {
  return LANGUAGE_CONFIG[language];
}

export function getLanguageName(language: ProgrammingLanguage): string {
  return LANGUAGE_CONFIG[language]?.name || language;
}

export function getLanguageTemplate(language: ProgrammingLanguage): string {
  return LANGUAGE_CONFIG[language]?.template || '';
}

export function isValidLanguage(language: string): language is ProgrammingLanguage {
  return language in LANGUAGE_CONFIG;
}

export function getSupportedLanguages(): ProgrammingLanguage[] {
  return Object.keys(LANGUAGE_CONFIG) as ProgrammingLanguage[];
}
