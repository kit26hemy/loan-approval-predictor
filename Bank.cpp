#include <winsock2.h>
#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <map>

#pragma comment(lib, "ws2_32.lib")
using namespace std;

// 1. Sample dataset: {income, loan_in_thousands, credit_history, approved(1/0)}
double data[][4] = {
    {4200,150,1,1}, {3400,90,1,1}, {2300,110,1,0}, {4500,120,1,1},
    {2900,130,0,0}, {4400,250,1,0}, {5800,130,0,0}, {7100,70,1,1},
    {1700,110,1,0}, {8400,110,1,1}, {3500,230,1,0}, {5300,80,1,1},
    {2600,150,1,0}, {6200,60,0,0}, {8100,130,1,1}, {3700,100,1,1}
};

struct Record {
    string user;
    int income;
    int loan;
    int credit;
    bool approved;
};

map<string, string> users = {{"admin", "1234"}};
vector<Record> history;
string currentUser = "";

// Simple loan approval rule (easy to explain in viva)
bool predictLoan(int income, int loan, int credit) {
    double ratio = (double)(loan * 1000) / (income * 12.0);
    if (credit == 0 && ratio > 0.3) return false;
    return ratio <= 0.65;
}

// Read a value like ?user=admin from the URL
string getValue(const string& req, const string& key) {
    size_t p = req.find(key + "=");
    if (p == string::npos) return "";
    p += key.size() + 1;
    size_t end = req.find_first_of("& \r\n", p);
    string val = req.substr(p, end - p);
    for (char& c : val) if (c == '+') c = ' ';
    return val;
}

string pageHead(const string& title) {
    return "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>" + title + "</title>"
           "<style>"
           "body{font-family:Arial,sans-serif;background:#f4f6f9;margin:0;padding:20px;}"
           ".box{max-width:820px;margin:auto;background:#fff;padding:24px;border-radius:10px;}"
           ".nav{display:flex;justify-content:space-between;margin-bottom:20px;}"
           ".cards{display:flex;gap:12px;margin-bottom:20px;}"
           ".card{flex:1;background:#eef2ff;padding:14px;border-radius:8px;text-align:center;}"
           "input,select,button{width:100%;padding:9px;margin:6px 0 12px;box-sizing:border-box;}"
           "button{background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;}"
           "table{width:100%;border-collapse:collapse;}"
           "th,td{border:1px solid #ddd;padding:8px;text-align:left;}"
           "</style></head><body><div class='box'>";
}

string authPage(bool isRegister, const string& msg) {
    string action = isRegister ? "/do-register" : "/do-login";
    string title = isRegister ? "Register" : "Login";
    string html = pageHead(title);
    html += "<h2>" + title + "</h2>";
    if (!msg.empty()) html += "<p style='color:red;'>" + msg + "</p>";
    html += "<form action='" + action + "'>"
            "Username <input name='user' required>"
            "Password <input type='password' name='pass' required>"
            "<button type='submit'>" + title + "</button></form>";
    if (isRegister)
        html += "<a href='/'>Back to Login</a>";
    else
        html += "<p>Demo: <b>admin</b> / <b>1234</b></p><a href='/register'>Create Account</a>";
    return html + "</div></body></html>";
}

string dashboardPage(const string& resultText = "") {
    int approved = 0;
    for (auto& r : history) if (r.approved) approved++;
    int total = (int)history.size();
    int rejected = total - approved;

    ostringstream out;
    out << pageHead("Dashboard")
        << "<div class='nav'><b>Loan Approval Dashboard</b>"
        << "<div>User: <b>" << currentUser << "</b> | <a href='/logout'>Logout</a></div></div>"
        << "<div class='cards'>"
        << "<div class='card'>Total<br><b>" << total << "</b></div>"
        << "<div class='card'>Approved<br><b>" << approved << "</b></div>"
        << "<div class='card'>Rejected<br><b>" << rejected << "</b></div>"
        << "</div>"
        << "<form action='/check'>"
        << "Monthly Income <input type='number' name='inc' value='4500' required>"
        << "Loan Amount (thousands) <input type='number' name='loan' value='120' required>"
        << "Credit History <select name='cr'><option value='1'>Good</option><option value='0'>Poor</option></select>"
        << "<button type='submit'>Check Loan Eligibility</button></form>";

    if (!resultText.empty())
        out << "<p><b>Result: " << resultText << "</b></p>";

    out << "<h3>History</h3><table><tr><th>User</th><th>Income</th><th>Loan</th><th>Status</th></tr>";
    for (int i = (int)history.size() - 1; i >= 0; i--) {
        auto& r = history[i];
        out << "<tr><td>" << r.user << "</td><td>" << r.income << "</td><td>" << r.loan
            << "k</td><td>" << (r.approved ? "APPROVED" : "REJECTED") << "</td></tr>";
    }
    out << "</table></div></body></html>";
    return out.str();
}

int main() {
    WSADATA wsa;
    WSAStartup(MAKEWORD(2, 2), &wsa);

    SOCKET server = socket(AF_INET, SOCK_STREAM, 0);
    sockaddr_in addr{AF_INET, htons(8080)};
    addr.sin_addr.s_addr = INADDR_ANY;
    bind(server, (sockaddr*)&addr, sizeof(addr));
    listen(server, 5);

    cout << "Running at http://localhost:8080\n";

    while (true) {
        SOCKET client = accept(server, nullptr, nullptr);
        if (client == INVALID_SOCKET) continue;

        char buf[2048] = {0};
        recv(client, buf, sizeof(buf) - 1, 0);
        string req(buf), html;

        if (req.find("GET /register") == 0) {
            html = authPage(true, "");
        } else if (req.find("GET /do-register") == 0) {
            string u = getValue(req, "user"), p = getValue(req, "pass");
            if (users.count(u)) html = authPage(true, "User already exists");
            else { users[u] = p; html = authPage(false, "Registered! Please login."); }
        } else if (req.find("GET /do-login") == 0) {
            string u = getValue(req, "user"), p = getValue(req, "pass");
            if (users.count(u) && users[u] == p) { currentUser = u; html = dashboardPage(); }
            else html = authPage(false, "Wrong username or password");
        } else if (req.find("GET /logout") == 0) {
            currentUser = "";
            html = authPage(false, "Logged out");
        } else if (req.find("GET /check") == 0 && !currentUser.empty()) {
            int inc = stoi(getValue(req, "inc"));
            int loan = stoi(getValue(req, "loan"));
            int cr = stoi(getValue(req, "cr"));
            bool ok = predictLoan(inc, loan, cr);
            history.push_back({currentUser, inc, loan, cr, ok});
            html = dashboardPage(ok ? "APPROVED" : "REJECTED");
        } else {
            html = currentUser.empty() ? authPage(false, "") : dashboardPage();
        }

        string resp = "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: " +
                      to_string(html.size()) + "\r\nConnection: close\r\n\r\n" + html;
        send(client, resp.c_str(), (int)resp.size(), 0);
        closesocket(client);
    }
}