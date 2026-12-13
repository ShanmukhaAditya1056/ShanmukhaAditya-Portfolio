import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import AboutDesk from './about/AboutDesk.jsx';
import AboutChat from './about/AboutChat.jsx';
import AboutEnd from './about/AboutEnd.jsx';

/**
 * About: his desk, seen from above. Easter egg: the phone on the desk has an unread message; picking it up swaps
 * the desk for a chat with him, and putting it down brings the desk back. `?about=chat` opens the chat directly.
 * AboutEnd closes the section before Skills.
 */
export default function About() {
  const [chat, setChat] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('about') === 'chat');
  const swapped = useRef(false);

  useEffect(() => {
    if (!swapped.current) return;
    // the section changed height: re-measure the scroll triggers below it and keep the reader at its top
    ScrollTrigger.refresh();
    const section = document.getElementById('about');
    if (section && section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: 'start' });
    // keyboard focus lands where the swap happened: the chat's heading, or the phone that opened it
    const target = chat ? document.getElementById('about-title') : section?.querySelector('.ad__obj--phone');
    if (target) {
      if (chat) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  }, [chat]);

  const swap = (on) => {
    swapped.current = true;
    setChat(on);
  };

  return (
    <>
      {chat ? <AboutChat onClose={() => swap(false)} /> : <AboutDesk onChat={() => swap(true)} />}
      <AboutEnd />
    </>
  );
}
