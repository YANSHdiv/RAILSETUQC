package com.railsetu.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaForwardController {
    @GetMapping(value = {"/dashboard", "/officer", "/controller", "/gantt", "/string-chart", "/ledger", "/analytics"})
    public String forward() {
        return "forward:/index.html";
    }
}
