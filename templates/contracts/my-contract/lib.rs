// {{intro}}
// {{hint}}
#![no_std]
use soroban_sdk::{contract, contractimpl, Env, String};

#[contract]
pub struct MyContract;

#[contractimpl]
impl MyContract {
    /// {{fn_doc}}
    pub fn hello(env: Env) -> String {
        String::from_str(&env, "{{text}}")
    }
}
