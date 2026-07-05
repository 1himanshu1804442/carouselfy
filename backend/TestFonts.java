package com.example.carouselfy.util;
import com.lowagie.text.FontFactory;
public class TestFonts {
    public static void main(String[] args) {
        System.out.println(FontFactory.registerDirectory("C:\\Windows\\Fonts"));
        for (String f : FontFactory.getRegisteredFonts()) {
            if (f.toLowerCase().contains("georgia")) System.out.println(f);
        }
    }
}
